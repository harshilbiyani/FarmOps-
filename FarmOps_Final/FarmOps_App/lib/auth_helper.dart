import 'package:flutter/material.dart';
import 'services/supabase_service.dart';
import 'services/user_preferences.dart';
import 'language_selection_page.dart';

/// Authentication helper functions for the app
class AuthHelper {
  /// Logout user from both Supabase and local storage
  static Future<void> logout(BuildContext context) async {
    // Show confirmation dialog
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: const Text('Logout'),
          content: const Text('Are you sure you want to logout?'),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(false),
              child: const Text('Cancel'),
            ),
            TextButton(
              onPressed: () => Navigator.of(context).pop(true),
              style: TextButton.styleFrom(foregroundColor: Colors.red),
              child: const Text('Logout'),
            ),
          ],
        );
      },
    );

    if (confirmed != true) return;

    try {
      // Sign out from Supabase
      await SupabaseService.signOut();

      // Clear local session
      await UserPreferences.clearUserSession();

      print('✅ User logged out successfully');

      if (!context.mounted) return;

      // Show success message
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Logged out successfully'),
          backgroundColor: Color(0xFF2BC24A),
        ),
      );

      // Navigate to language selection page (initial screen)
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (context) => const LanguageSelectionPage()),
        (route) => false, // Remove all previous routes
      );
    } catch (e) {
      print('❌ Error during logout: $e');

      if (!context.mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Error during logout: ${e.toString()}'),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  /// Check if user session is valid
  static Future<bool> isSessionValid() async {
    // Check Supabase session
    if (SupabaseService.isAuthenticated()) {
      return true;
    }

    // Check local session
    final isLoggedIn = await UserPreferences.isLoggedIn();
    if (!isLoggedIn) return false;

    // Check if session is expired
    final isExpired = await UserPreferences.isSessionExpired();
    return !isExpired;
  }

  /// Get current user ID
  static Future<String?> getCurrentUserId() async {
    // Try to get from Supabase first
    final supabaseUser = SupabaseService.getCurrentUser();
    if (supabaseUser != null) {
      return supabaseUser.id;
    }

    // Fallback to local storage
    return await UserPreferences.getUserId();
  }

  /// Get current user phone number
  static Future<String?> getCurrentUserPhone() async {
    // Try to get from Supabase first
    final supabaseUser = SupabaseService.getCurrentUser();
    if (supabaseUser?.phone != null) {
      return supabaseUser!.phone!.replaceFirst('+91', '');
    }

    // Fallback to local storage
    return await UserPreferences.getMobileNumber();
  }

  /// Refresh user session if needed
  static Future<bool> refreshSessionIfNeeded() async {
    final isExpired = await UserPreferences.isSessionExpired();

    if (isExpired) {
      final result = await SupabaseService.refreshSession();

      if (result['success']) {
        // Update local storage with new tokens
        final mobileNumber = await UserPreferences.getMobileNumber();
        final userId = await UserPreferences.getUserId();
        final session = result['session'];

        if (mobileNumber != null && userId != null) {
          await UserPreferences.saveUserSession(
            mobileNumber: mobileNumber,
            userId: userId,
            accessToken: session?['access_token'],
            refreshToken: session?['refresh_token'],
            expiresAt: session?['expires_at'],
          );
          return true;
        }
      }
      return false;
    }

    return true; // Session is still valid
  }
}
