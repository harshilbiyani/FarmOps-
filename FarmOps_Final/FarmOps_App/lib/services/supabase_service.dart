import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';

class SupabaseService {
  static final SupabaseService _instance = SupabaseService._internal();
  factory SupabaseService() => _instance;
  SupabaseService._internal();

  static SupabaseClient get client => Supabase.instance.client;

  /// Initialize Supabase
  static Future<void> initialize() async {
    final supabaseUrl = dotenv.env['SUPABASE_URL'];
    final supabaseAnonKey = dotenv.env['SUPABASE_ANON_KEY'];

    if (supabaseUrl == null || supabaseAnonKey == null) {
      throw Exception(
        'Supabase credentials not found! Make sure .env file exists with SUPABASE_URL and SUPABASE_ANON_KEY',
      );
    }

    await Supabase.initialize(
      url: supabaseUrl,
      anonKey: supabaseAnonKey,
      authOptions: const FlutterAuthClientOptions(
        authFlowType: AuthFlowType.pkce,
      ),
    );
    print('✅ Supabase initialized');
  }

  /// Sign in with phone number OTP
  /// This sends an OTP to the user's phone number
  /// Phone number should be in E.164 format: +919876543210
  static Future<Map<String, dynamic>> signInWithPhone(
    String phoneNumber,
  ) async {
    try {
      // Phone number should already be in E.164 format (+countrycode + number)
      print('📱 Attempting to send OTP to: $phoneNumber');

      await client.auth.signInWithOtp(
        phone: phoneNumber,
        shouldCreateUser: true, // Automatically create user if doesn't exist
      );

      print('✅ OTP request sent successfully');

      return {
        'success': true,
        'message': 'OTP sent successfully to $phoneNumber',
        'phone': phoneNumber,
      };
    } on AuthException catch (e) {
      print('❌ Supabase Auth Error: ${e.message}');
      print('   Error code: ${e.statusCode}');
      
      // Check if it's due to SMS provider not configured
      if (e.message.toLowerCase().contains('sms') || 
          e.message.toLowerCase().contains('provider') ||
          e.message.toLowerCase().contains('twilio')) {
        return {
          'success': false,
          'message': 'SMS provider not configured. Please set up Twilio in Supabase dashboard or use email authentication instead.',
          'needsConfiguration': true,
        };
      }
      
      return {'success': false, 'message': e.message};
    } catch (e) {
      print('❌ Error sending OTP: $e');
      return {
        'success': false,
        'message': 'An error occurred while sending OTP',
      };
    }
  }

  /// Verify OTP and sign in
  /// Phone number should be in E.164 format: +919876543210
  static Future<Map<String, dynamic>> verifyOTP({
    required String phoneNumber,
    required String otp,
  }) async {
    try {
      // Phone number should already be in E.164 format
      print('🔐 Attempting to verify OTP for: $phoneNumber');

      final response = await client.auth.verifyOTP(
        phone: phoneNumber,
        token: otp,
        type: OtpType.sms,
      );

      if (response.session != null && response.user != null) {
        print('✅ User authenticated: ${response.user!.id}');
        print('   Phone: ${response.user!.phone}');

        // Save additional user data if needed
        await _saveUserMetadata(response.user!);

        return {
          'success': true,
          'message': 'Login successful',
          'user': {
            'id': response.user!.id,
            'phone': response.user!.phone,
            'email': response.user!.email,
            'created_at': response.user!.createdAt,
          },
          'session': {
            'access_token': response.session!.accessToken,
            'refresh_token': response.session!.refreshToken,
            'expires_at': response.session!.expiresAt,
          },
        };
      } else {
        return {'success': false, 'message': 'Invalid OTP'};
      }
    } on AuthException catch (e) {
      print('❌ Supabase Auth Error: ${e.message}');
      return {'success': false, 'message': e.message};
    } catch (e) {
      print('❌ Error verifying OTP: $e');
      return {
        'success': false,
        'message': 'An error occurred while verifying OTP',
      };
    }
  }

  /// Save additional user metadata to a custom users table
  static Future<void> _saveUserMetadata(User user) async {
    try {
      // Check if user already exists in custom table
      final existingUser = await client
          .from('users')
          .select()
          .eq('id', user.id)
          .maybeSingle();

      if (existingUser == null) {
        // Insert new user
        await client.from('users').insert({
          'id': user.id,
          'phone': user.phone,
          'created_at': user.createdAt,
          'last_sign_in': DateTime.now().toIso8601String(),
        });
        print('✅ User metadata saved');
      } else {
        // Update last sign in
        await client
            .from('users')
            .update({'last_sign_in': DateTime.now().toIso8601String()})
            .eq('id', user.id);
        print('✅ User metadata updated');
      }
    } catch (e) {
      print('⚠️ Error saving user metadata: $e');
      // Don't throw error as this is not critical
    }
  }

  /// Get current authenticated user
  static User? getCurrentUser() {
    return client.auth.currentUser;
  }

  /// Get current session
  static Session? getCurrentSession() {
    return client.auth.currentSession;
  }

  /// Check if user is authenticated
  static bool isAuthenticated() {
    return client.auth.currentSession != null;
  }

  /// Sign out
  static Future<Map<String, dynamic>> signOut() async {
    try {
      await client.auth.signOut();
      print('✅ User signed out');
      return {'success': true, 'message': 'Signed out successfully'};
    } catch (e) {
      print('❌ Error signing out: $e');
      return {'success': false, 'message': 'Failed to sign out'};
    }
  }

  /// Refresh session
  static Future<Map<String, dynamic>> refreshSession() async {
    try {
      final response = await client.auth.refreshSession();
      if (response.session != null) {
        return {
          'success': true,
          'session': {
            'access_token': response.session!.accessToken,
            'refresh_token': response.session!.refreshToken,
            'expires_at': response.session!.expiresAt,
          },
        };
      } else {
        return {'success': false, 'message': 'Failed to refresh session'};
      }
    } catch (e) {
      print('❌ Error refreshing session: $e');
      return {'success': false, 'message': 'Failed to refresh session'};
    }
  }

  /// Listen to auth state changes
  static Stream<AuthState> get authStateChanges {
    return client.auth.onAuthStateChange;
  }

  /// Update user profile data in custom table
  static Future<Map<String, dynamic>> updateUserProfile({
    required String userId,
    String? name,
    String? location,
    String? landSize,
    String? profileImageUrl,
  }) async {
    try {
      Map<String, dynamic> updates = {};

      if (name != null) updates['name'] = name;
      if (location != null) updates['location'] = location;
      if (landSize != null) updates['land_size'] = landSize;
      if (profileImageUrl != null) {
        updates['profile_image_url'] = profileImageUrl;
      }

      if (updates.isEmpty) {
        return {'success': false, 'message': 'No updates provided'};
      }

      updates['updated_at'] = DateTime.now().toIso8601String();

      await client.from('users').update(updates).eq('id', userId);

      print('✅ User profile updated');
      return {'success': true, 'message': 'Profile updated successfully'};
    } catch (e) {
      print('❌ Error updating profile: $e');
      return {'success': false, 'message': 'Failed to update profile'};
    }
  }

  /// Get user profile data from custom table
  static Future<Map<String, dynamic>> getUserProfile(String userId) async {
    try {
      final data = await client
          .from('users')
          .select()
          .eq('id', userId)
          .single();

      return {'success': true, 'profile': data};
    } catch (e) {
      print('❌ Error getting profile: $e');
      return {'success': false, 'message': 'Failed to get profile'};
    }
  }
}
