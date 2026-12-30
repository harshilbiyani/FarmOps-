import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

class AppLocalizations {
  final Locale locale;
  Map<String, dynamic> _localizedStrings = {};

  AppLocalizations(this.locale);

  // Helper method to access AppLocalizations instance
  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  // Static member to have a simple access to the delegate from the MaterialApp
  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  // Load JSON file based on locale
  Future<bool> load() async {
    try {
      String jsonString = await rootBundle.loadString(
        'assets/lang/${locale.languageCode}.json',
      );
      Map<String, dynamic> jsonMap = json.decode(jsonString);
      _localizedStrings = jsonMap;
      return true;
    } catch (e) {
      debugPrint('Error loading locale ${locale.languageCode}: $e');
      // Fallback to English
      if (locale.languageCode != 'en') {
        try {
          String jsonString = await rootBundle.loadString(
            'assets/lang/en.json',
          );
          Map<String, dynamic> jsonMap = json.decode(jsonString);
          _localizedStrings = jsonMap;
          return true;
        } catch (e) {
          debugPrint('Error loading fallback locale: $e');
          return false;
        }
      }
      return false;
    }
  }

  // Main translation method with fallback support
  String translate(String key) {
    try {
      // Support nested keys like "common_buttons.save"
      List<String> keys = key.split('.');
      dynamic value = _localizedStrings;

      for (String k in keys) {
        if (value is Map<String, dynamic> && value.containsKey(k)) {
          value = value[k];
        } else {
          // Key not found, return the key itself as fallback
          return key;
        }
      }

      return value.toString();
    } catch (e) {
      debugPrint('Translation error for key "$key": $e');
      return key;
    }
  }

  // Convenience getters for common sections
  String get appName => translate('app_name');
  String get welcome => translate('welcome');
  String get tagline => translate('tagline');

  // Common buttons
  String get save => translate('common_buttons.save');
  String get cancel => translate('common_buttons.cancel');
  String get next => translate('common_buttons.next');
  String get back => translate('common_buttons.back');
  String get submit => translate('common_buttons.submit');
  String get continueBtn => translate('common_buttons.continue');
  String get getStarted => translate('common_buttons.get_started');
  String get done => translate('common_buttons.done');
  String get ok => translate('common_buttons.ok');
  String get yes => translate('common_buttons.yes');
  String get no => translate('common_buttons.no');
  String get resend => translate('common_buttons.resend');
  String get calculate => translate('common_buttons.calculate');
  String get uploadImage => translate('common_buttons.upload_image');
  String get takePhoto => translate('common_buttons.take_photo');
  String get fromGallery => translate('common_buttons.from_gallery');
  String get analyze => translate('common_buttons.analyze');
  String get search => translate('common_buttons.search');
  String get send => translate('common_buttons.send');

  // Navigation
  String get home => translate('navigation.home');
  String get profile => translate('navigation.profile');
  String get settings => translate('navigation.settings');
  String get logout => translate('navigation.logout');

  // Form labels
  String get name => translate('form_labels.name');
  String get email => translate('form_labels.email');
  String get phone => translate('form_labels.phone');
  String get mobileNumber => translate('form_labels.mobile_number');
  String get location => translate('form_labels.location');
  String get password => translate('form_labels.password');
  String get enterMobileNumber => translate('form_labels.enter_mobile_number');
  String get enterName => translate('form_labels.enter_name');
  String get enterLocation => translate('form_labels.enter_location');
  String get landSize => translate('form_labels.land_size');

  // Messages
  String get loading => translate('messages.loading');
  String get success => translate('messages.success');
  String get error => translate('messages.error');
  String get pleaseWait => translate('messages.please_wait');
  String get noData => translate('messages.no_data');
  String get tryAgain => translate('messages.try_again');
  String get invalidOtp => translate('messages.invalid_otp');
  String get otpResent => translate('messages.otp_resent');
  String get failedResendOtp => translate('messages.failed_resend_otp');
  String get enterCompleteOtp => translate('messages.enter_complete_otp');
  String get loginSuccessful => translate('messages.login_successful');
  String get errorOccurred => translate('messages.error_occurred');
  String get didntReceiveOtp => translate('messages.didnt_receive_otp');
  String get otpSentTo => translate('messages.otp_sent_to');
  String get verificationCodeSent =>
      translate('messages.verification_code_sent');
  String get uploading => translate('messages.uploading');
  String get analyzing => translate('messages.analyzing');
  String get fetchingData => translate('messages.fetching_data');
  String get noImageSelected => translate('messages.no_image_selected');
  String get pleaseSelectImage => translate('messages.please_select_image');

  // Features
  String get locationBasedRecommendation =>
      translate('features.location_based_recommendation');
  String get soilBasedCropRecommendation =>
      translate('features.soil_based_crop_recommendation');
  String get professionalAdvisor => translate('features.professional_advisor');
  String get governmentSchemes => translate('features.government_schemes');
  String get weatherForecast => translate('features.weather_forecast');
  String get diseaseDetection => translate('features.disease_detection');
  String get marketAnalysis => translate('features.market_analysis');
  String get profitLossCalculator =>
      translate('features.profit_loss_calculator');

  // Language
  String get selectLanguage => translate('language.select_language');
  String get english => translate('language.english');
  String get hindi => translate('language.hindi');
  String get marathi => translate('language.marathi');

  // OTP
  String get verificationCode => translate('otp.verification_code');
  String get verifyContinue => translate('otp.verify_continue');
  String get enterOtp => translate('otp.enter_otp');

  // Chatbot
  String get farmAssistant => translate('chatbot.farm_assistant');
  String get askAnything => translate('chatbot.ask_anything');
  String get typeMessage => translate('chatbot.type_message');
  String get hello => translate('chatbot.hello');
  String get poweredBy => translate('chatbot.powered_by');

  // Disease Detection
  String get diseaseDetectionTitle => translate('disease.disease_detection');
  String get uploadPlantImage => translate('disease.upload_plant_image');
  String get takePhotoDesc => translate('disease.take_photo_desc');
  String get analyzingImage => translate('disease.analyzing_image');
  String get diseaseFound => translate('disease.disease_found');
  String get healthyPlant => translate('disease.healthy_plant');
  String get confidence => translate('disease.confidence');
  String get treatment => translate('disease.treatment');
  String get symptoms => translate('disease.symptoms');
  String get prevention => translate('disease.prevention');

  // Weather
  String get currentWeather => translate('weather.current_weather');
  String get temperature => translate('weather.temperature');
  String get humidity => translate('weather.humidity');
  String get windSpeed => translate('weather.wind_speed');
  String get rainfall => translate('weather.rainfall');
  String get forecast7Days => translate('weather.forecast_7_days');
  String get feelsLike => translate('weather.feels_like');
  String get today => translate('weather.today');
  String get enterCity => translate('weather.enter_city');
  String get searchLocation => translate('weather.search_location');

  // Soil
  String get soilRecommendation => translate('soil.soil_recommendation');
  String get soilType => translate('soil.soil_type');
  String get selectSoilType => translate('soil.select_soil_type');
  String get nitrogen => translate('soil.nitrogen');
  String get phosphorus => translate('soil.phosphorus');
  String get potassium => translate('soil.potassium');
  String get phLevel => translate('soil.ph_level');
  String get getRecommendation => translate('soil.get_recommendation');
  String get recommendedCrops => translate('soil.recommended_crops');
  String get soilAnalysis => translate('soil.soil_analysis');
  String get enterSoilDetails => translate('soil.enter_soil_details');
}

// LocalizationsDelegate implementation
class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  bool isSupported(Locale locale) {
    // Support English, Hindi, and Marathi
    return ['en', 'hi', 'mr'].contains(locale.languageCode);
  }

  @override
  Future<AppLocalizations> load(Locale locale) async {
    AppLocalizations localizations = AppLocalizations(locale);
    await localizations.load();
    return localizations;
  }

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

// Extension method for easy translation access
extension TranslationExtension on String {
  String tr(BuildContext context) {
    return AppLocalizations.of(context).translate(this);
  }
}
