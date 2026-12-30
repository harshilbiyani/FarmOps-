import 'package:flutter/material.dart';
import 'user_preferences.dart';

class LocaleProvider extends ChangeNotifier {
  Locale _locale = const Locale('en');

  Locale get locale => _locale;

  LocaleProvider() {
    _loadLocale();
  }

  // Load saved locale from SharedPreferences
  Future<void> _loadLocale() async {
    final savedLanguageCode = await UserPreferences.getLanguage();
    if (savedLanguageCode != null) {
      _locale = Locale(savedLanguageCode);
      notifyListeners();
    } else {
      // Use system locale with fallback to English
      _setSystemLocale();
    }
  }

  // Set locale based on system settings
  void _setSystemLocale() {
    final systemLocale = WidgetsBinding.instance.platformDispatcher.locale;
    if (_isSupported(systemLocale.languageCode)) {
      _locale = Locale(systemLocale.languageCode);
    } else {
      _locale = const Locale('en'); // Fallback to English
    }
    notifyListeners();
  }

  // Check if language code is supported
  bool _isSupported(String languageCode) {
    return ['en', 'hi', 'mr'].contains(languageCode);
  }

  // Change locale and save to SharedPreferences
  Future<void> setLocale(Locale locale) async {
    if (!_isSupported(locale.languageCode)) {
      return;
    }

    _locale = locale;
    await UserPreferences.saveLanguage(locale.languageCode);
    notifyListeners();
  }

  // Convenience methods for changing language
  Future<void> setEnglish() async {
    await setLocale(const Locale('en'));
  }

  Future<void> setHindi() async {
    await setLocale(const Locale('hi'));
  }

  Future<void> setMarathi() async {
    await setLocale(const Locale('mr'));
  }

  // Get current language name
  String get currentLanguageName {
    switch (_locale.languageCode) {
      case 'en':
        return 'English';
      case 'hi':
        return 'हिंदी';
      case 'mr':
        return 'मराठी';
      default:
        return 'English';
    }
  }

  // Get current language code
  String get languageCode => _locale.languageCode;
}
