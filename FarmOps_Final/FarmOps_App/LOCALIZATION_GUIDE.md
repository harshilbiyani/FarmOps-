# FarmOps Localization Guide

## Overview

This guide explains how to use the multilingual support system in FarmOps Flutter app. The app currently supports **English (en)**, **Hindi (hi)**, and **Marathi (mr)**.

## Architecture

The localization system consists of:

1. **JSON Translation Files** (`assets/lang/`)

   - `en.json` - English translations
   - `hi.json` - Hindi translations (Devanagari script)
   - `mr.json` - Marathi translations (Devanagari script)

2. **AppLocalizations Service** (`lib/services/app_localizations.dart`)

   - Loads JSON files
   - Provides translations via `translate()` method
   - Includes convenience getters for common strings

3. **LocaleProvider** (`lib/services/locale_provider.dart`)

   - Manages app language state
   - Persists language preference
   - Detects system locale with English fallback

4. **LanguageSwitcher Widget** (`lib/widgets/language_switcher.dart`)
   - Reusable UI component for language selection
   - Two display modes: dropdown and button grid

## How to Use Localization in Your Pages

### Step 1: Import AppLocalizations

```dart
import 'services/app_localizations.dart';
```

### Step 2: Get the Localization Instance

In your `build` method, get the localization instance:

```dart
@override
Widget build(BuildContext context) {
  final loc = AppLocalizations.of(context);

  return Scaffold(
    // Use loc to access translations
  );
}
```

### Step 3: Use Translations

Replace hardcoded strings with localized versions:

```dart
// ❌ Before (hardcoded)
Text('Save'),
TextField(labelText: 'Name'),
AppBar(title: Text('Profile')),

// ✅ After (localized)
Text(loc.save),
TextField(labelText: loc.name),
AppBar(title: Text(loc.profile)),
```

## Available Translation Keys

### Common Buttons

```dart
loc.save          // Save
loc.cancel        // Cancel
loc.next          // Next
loc.back          // Back
loc.submit        // Submit
loc.continueBtn   // Continue
loc.getStarted    // Get Started
loc.done          // Done
loc.ok            // OK
loc.yes           // Yes
loc.no            // No
```

### Navigation

```dart
loc.home          // Home
loc.profile       // Profile
loc.settings      // Settings
loc.logout        // Logout
```

### Form Labels

```dart
loc.name                  // Name
loc.email                 // Email
loc.phone                 // Phone
loc.mobileNumber          // Mobile Number
loc.location              // Location
loc.password              // Password
loc.landSize              // Land Size (acres)
loc.enterMobileNumber     // Enter your Mobile Number
loc.enterName             // Enter Name
loc.enterLocation         // Enter Location
```

### Messages

```dart
loc.loading       // Loading...
loc.success       // Success
loc.error         // Error
loc.pleaseWait    // Please wait
loc.noData        // No data available
loc.tryAgain      // Try again
```

### Features

```dart
loc.weatherForecast       // Weather Forecast
loc.soilRecommendation    // Soil Recommendation
loc.cropRecommendation    // Crop Recommendation
loc.diseaseDetection      // Disease Detection
loc.marketAnalysis        // Market Analysis
loc.profitLossCalculator  // Profit/Loss Calculator
loc.waterManagement       // Water Management
loc.governmentSchemes     // Government Schemes
```

### Language Names

```dart
loc.english       // English
loc.hindi         // हिन्दी
loc.marathi       // मराठी
loc.selectLanguage // Select Language
```

### General

```dart
loc.appName       // FarmOps
loc.welcome       // Welcome to FarmOps
loc.tagline       // Your Smart Farming Companion
```

## Using the LanguageSwitcher Widget

### Dropdown Mode (Compact)

```dart
import 'package:farmops_flutter/widgets/language_switcher.dart';

LanguageSwitcher(
  mode: LanguageSwitcherMode.dropdown,
  selectedColor: Theme.of(context).primaryColor,
)
```

### Button Grid Mode (Full-Width Cards)

```dart
LanguageSwitcher(
  mode: LanguageSwitcherMode.buttons,
  selectedColor: Color(0xFF4CAF50),
)
```

## Programmatically Changing Language

Access the `LocaleProvider` to change language:

```dart
import 'package:provider/provider.dart';
import 'services/locale_provider.dart';

// In your widget
final localeProvider = Provider.of<LocaleProvider>(context, listen: false);

// Change to specific language
localeProvider.setEnglish();
localeProvider.setHindi();
localeProvider.setMarathi();

// Or set by locale code
localeProvider.setLocale(Locale('hi')); // Hindi
```

## Adding New Translation Keys

### 1. Add to JSON Files

Update all three JSON files (`en.json`, `hi.json`, `mr.json`):

**en.json:**

```json
{
  "common_buttons": {
    "delete": "Delete"
  }
}
```

**hi.json:**

```json
{
  "common_buttons": {
    "delete": "हटाएं"
  }
}
```

**mr.json:**

```json
{
  "common_buttons": {
    "delete": "हटवा"
  }
}
```

### 2. Add Getter to AppLocalizations

In `lib/services/app_localizations.dart`:

```dart
String get delete => translate('common_buttons.delete');
```

### 3. Use in Your Widget

```dart
Text(loc.delete)
```

## Extension Method (Alternative Syntax)

You can also use the extension method for a more concise syntax:

```dart
Text('common_buttons.save'.tr(context))
Text('form_labels.name'.tr(context))
```

However, using the getters (`loc.save`, `loc.name`) is recommended for:

- Type safety (compile-time checking)
- Autocomplete support
- Easier refactoring

## Current Implementation Status

✅ **Fully Localized Pages:**

- `language_selection_page.dart`
- `home_page.dart`
- `profile_page.dart`
- `mobile_login_page.dart`
- `login_page.dart`

📝 **Remaining Pages to Localize:**

- `chatbot_page.dart`
- `crop_recommendation_results_page.dart`
- `disease_detection_page.dart`
- `government_schemes_page.dart`
- `growth_timeline_page.dart`
- `market_analysis_page.dart`
- `otp_verification_page.dart`
- `professional_advisor_page.dart`
- `profit_loss_calculator_page.dart`
- `soil_recommendation_page.dart`
- `water_consumption_page.dart`
- `water_recommendation_page.dart`
- `weather_forecast_page.dart`
- And others...

## Best Practices

### ✅ Do:

- Always use `loc` variable name for consistency
- Add translations for all user-facing text
- Keep translation keys organized in logical groups
- Test with all three languages
- Use `final loc = AppLocalizations.of(context);` at the start of `build()`

### ❌ Don't:

- Hardcode user-facing strings
- Forget to add keys to all three JSON files
- Use `.tr(context)` when a getter is available
- Call `AppLocalizations.of(context)` multiple times (assign to variable once)

## Example: Complete Page Localization

```dart
import 'package:flutter/material.dart';
import 'services/app_localizations.dart';

class ExamplePage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(
        title: Text(loc.profile),
      ),
      body: Padding(
        padding: EdgeInsets.all(16),
        child: Column(
          children: [
            Text(loc.welcome),
            SizedBox(height: 20),
            TextField(
              decoration: InputDecoration(
                labelText: loc.name,
                hintText: loc.enterName,
              ),
            ),
            SizedBox(height: 20),
            ElevatedButton(
              onPressed: () {},
              child: Text(loc.save),
            ),
          ],
        ),
      ),
    );
  }
}
```

## Testing Localization

1. **Change Language in App:**

   - Use the language selector on the Language Selection Page
   - Or use the LanguageSwitcher widget in Settings

2. **Test All Languages:**

   - English: Verify all text displays correctly
   - Hindi: Check Devanagari script rendering
   - Marathi: Check Devanagari script rendering

3. **Verify Persistence:**
   - Change language
   - Close and reopen app
   - Language should be remembered

## Troubleshooting

### "The getter 'xyz' isn't defined for the type 'AppLocalizations'"

**Solution:** Add the getter to `AppLocalizations` class:

```dart
String get xyz => translate('section.key');
```

### Translation shows key instead of text

**Solution:** Check that:

1. Key exists in all JSON files
2. JSON structure matches the key path
3. JSON files are valid (no syntax errors)

### Language doesn't change

**Solution:**

1. Check that LocaleProvider is in the MultiProvider
2. Verify Consumer2 is wrapping MaterialApp
3. Check that locale is being set correctly

## Support

For questions or issues with localization, please refer to:

- JSON files: `assets/lang/*.json`
- Service files: `lib/services/app_localizations.dart`, `lib/services/locale_provider.dart`
- Example implementations: `lib/profile_page.dart`, `lib/home_page.dart`

---

**Last Updated:** Current implementation
**Supported Languages:** English, Hindi, Marathi
**Architecture Pattern:** Provider + JSON + Convenience Getters
