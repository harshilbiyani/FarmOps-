import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'splash_screen.dart';
import 'services/user_preferences.dart';
import 'services/theme_provider.dart';
import 'services/locale_provider.dart';
import 'services/app_localizations.dart';
import 'services/supabase_service.dart';
import 'home_page.dart';
import 'language_selection_page.dart';
import 'profile_page.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Load environment variables
  try {
    await dotenv.load(fileName: '.env');
    print('✅ Environment variables loaded');
  } catch (e) {
    print('⚠️ Failed to load .env file: $e');
    print('   Make sure .env file exists in the root directory');
  }

  // Initialize Supabase
  try {
    await SupabaseService.initialize();
  } catch (e) {
    print('⚠️ Supabase initialization failed: $e');
    print('   App will continue with basic functionality');
  }

  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => ThemeProvider()),
        ChangeNotifierProvider(create: (_) => LocaleProvider()),
      ],
      child: const MyApp(),
    ),
  );
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return Consumer2<ThemeProvider, LocaleProvider>(
      builder: (context, themeProvider, localeProvider, child) {
        return MaterialApp(
          title: 'FarmOps',
          debugShowCheckedModeBanner: false,

          // Localization configuration
          locale: localeProvider.locale,
          supportedLocales: const [
            Locale('en'), // English
            Locale('hi'), // Hindi
            Locale('mr'), // Marathi
          ],
          localizationsDelegates: const [
            AppLocalizations.delegate,
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          theme: themeProvider.lightTheme.copyWith(
            textTheme: GoogleFonts.poppinsTextTheme(),
          ),
          darkTheme: themeProvider.darkTheme.copyWith(
            textTheme: GoogleFonts.poppinsTextTheme(ThemeData.dark().textTheme),
          ),
          themeMode: themeProvider.isDarkMode
              ? ThemeMode.dark
              : ThemeMode.light,
          home: const InitialScreen(),
          routes: {'/profile': (context) => const ProfilePage()},
        );
      },
    );
  }
}

class InitialScreen extends StatefulWidget {
  const InitialScreen({super.key});

  @override
  State<InitialScreen> createState() => _InitialScreenState();
}

class _InitialScreenState extends State<InitialScreen> {
  @override
  void initState() {
    super.initState();
    _checkLoginStatus();
  }

  Future<void> _checkLoginStatus() async {
    // Show splash screen for 3 seconds
    await Future.delayed(const Duration(seconds: 3));

    if (!mounted) return;

    // Check Supabase session first (only if initialized)
    try {
      final supabaseSession = SupabaseService.getCurrentSession();
      final supabaseUser = SupabaseService.getCurrentUser();

      if (supabaseSession != null && supabaseUser != null) {
        print('✅ Active Supabase session found');
        print('   User ID: ${supabaseUser.id}');
        print('   Phone: ${supabaseUser.phone}');

        // Extract phone number from Supabase (remove +91 prefix)
        String? phone = supabaseUser.phone;
        if (phone != null) {
          if (phone.startsWith('+91')) {
            phone = phone.replaceFirst('+91', '');
          }

          // Save to local preferences for offline access
          await UserPreferences.saveUserSession(
            mobileNumber: phone,
            userId: supabaseUser.id,
            accessToken: supabaseSession.accessToken,
            refreshToken: supabaseSession.refreshToken,
            expiresAt: supabaseSession.expiresAt,
          );

          if (mounted) {
            // Navigate to home page
            Navigator.of(context).pushReplacement(
              MaterialPageRoute(
                builder: (context) => HomePage(mobileNumber: phone!),
              ),
            );
            return;
          }
        }
      }
    } catch (e) {
      print('⚠️ Supabase not initialized, checking local session: $e');
    }

    // Fallback: Check local session
    final isLoggedIn = await UserPreferences.isLoggedIn();

    if (isLoggedIn) {
      // Check if session is expired
      final isExpired = await UserPreferences.isSessionExpired();

      if (!isExpired) {
        // Get saved user data
        final mobileNumber = await UserPreferences.getMobileNumber();

        if (mobileNumber != null && mounted) {
          print('✅ Valid local session found');
          print('   Mobile: $mobileNumber');

          // Navigate to home page
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder: (context) => HomePage(mobileNumber: mobileNumber),
            ),
          );
          return;
        }
      } else {
        // Session expired, try to refresh
        print('⚠️ Session expired, attempting refresh...');
        final refreshResult = await SupabaseService.refreshSession();

        if (refreshResult['success'] && mounted) {
          print('✅ Session refreshed successfully');
          final mobileNumber = await UserPreferences.getMobileNumber();

          if (mobileNumber != null) {
            final session = refreshResult['session'];

            // Update local storage with new tokens
            final userId = await UserPreferences.getUserId();
            await UserPreferences.saveUserSession(
              mobileNumber: mobileNumber,
              userId: userId ?? '',
              accessToken: session?['access_token'],
              refreshToken: session?['refresh_token'],
              expiresAt: session?['expires_at'],
            );

            Navigator.of(context).pushReplacement(
              MaterialPageRoute(
                builder: (context) => HomePage(mobileNumber: mobileNumber),
              ),
            );
            return;
          }
        } else {
          // Refresh failed, clear session
          print('❌ Session refresh failed, clearing session');
          await UserPreferences.clearUserSession();
        }
      }
    }

    // No valid session, navigate to language selection page
    if (mounted) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (context) => const LanguageSelectionPage()),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return const SplashScreen();
  }
}
