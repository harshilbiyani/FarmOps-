import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../services/locale_provider.dart';
import '../services/app_localizations.dart';

class LanguageSwitcher extends StatelessWidget {
  final bool showAsDropdown;
  final Color? backgroundColor;
  final Color? textColor;

  const LanguageSwitcher({
    super.key,
    this.showAsDropdown = false,
    this.backgroundColor,
    this.textColor,
  });

  @override
  Widget build(BuildContext context) {
    if (showAsDropdown) {
      return _buildDropdown(context);
    } else {
      return _buildButtons(context);
    }
  }

  Widget _buildDropdown(BuildContext context) {
    final localeProvider = Provider.of<LocaleProvider>(context);
    final localizations = AppLocalizations.of(context);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      decoration: BoxDecoration(
        color: backgroundColor ?? Colors.white,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.grey.shade300),
      ),
      child: DropdownButton<String>(
        value: localeProvider.languageCode,
        underline: const SizedBox(),
        icon: Icon(Icons.language, color: textColor ?? Colors.black87),
        dropdownColor: backgroundColor ?? Colors.white,
        style: GoogleFonts.poppins(
          color: textColor ?? Colors.black87,
          fontSize: 14,
        ),
        items: [
          DropdownMenuItem(
            value: 'en',
            child: Row(
              children: [const Text('🇬🇧 '), Text(localizations.english)],
            ),
          ),
          DropdownMenuItem(
            value: 'hi',
            child: Row(
              children: [const Text('🇮🇳 '), Text(localizations.hindi)],
            ),
          ),
          DropdownMenuItem(
            value: 'mr',
            child: Row(
              children: [const Text('🇮🇳 '), Text(localizations.marathi)],
            ),
          ),
        ],
        onChanged: (String? newValue) {
          if (newValue != null) {
            localeProvider.setLocale(Locale(newValue));
          }
        },
      ),
    );
  }

  Widget _buildButtons(BuildContext context) {
    final localeProvider = Provider.of<LocaleProvider>(context);
    final currentLang = localeProvider.languageCode;

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        _LanguageButton(
          label: 'English',
          code: 'en',
          isSelected: currentLang == 'en',
          onTap: () => localeProvider.setEnglish(),
          backgroundColor: backgroundColor,
          textColor: textColor,
        ),
        const SizedBox(width: 8),
        _LanguageButton(
          label: 'हिंदी',
          code: 'hi',
          isSelected: currentLang == 'hi',
          onTap: () => localeProvider.setHindi(),
          backgroundColor: backgroundColor,
          textColor: textColor,
        ),
        const SizedBox(width: 8),
        _LanguageButton(
          label: 'मराठी',
          code: 'mr',
          isSelected: currentLang == 'mr',
          onTap: () => localeProvider.setMarathi(),
          backgroundColor: backgroundColor,
          textColor: textColor,
        ),
      ],
    );
  }
}

class _LanguageButton extends StatelessWidget {
  final String label;
  final String code;
  final bool isSelected;
  final VoidCallback onTap;
  final Color? backgroundColor;
  final Color? textColor;

  const _LanguageButton({
    required this.label,
    required this.code,
    required this.isSelected,
    required this.onTap,
    this.backgroundColor,
    this.textColor,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: isSelected
              ? (backgroundColor ?? const Color(0xFF2BC24A))
              : Colors.grey.shade200,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: isSelected
                ? (backgroundColor ?? const Color(0xFF2BC24A))
                : Colors.grey.shade300,
            width: 2,
          ),
        ),
        child: Text(
          label,
          style: GoogleFonts.poppins(
            color: isSelected ? Colors.white : (textColor ?? Colors.black87),
            fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
            fontSize: 14,
          ),
        ),
      ),
    );
  }
}
