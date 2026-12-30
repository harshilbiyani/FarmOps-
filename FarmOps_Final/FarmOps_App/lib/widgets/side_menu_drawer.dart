import 'dart:io';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../services/user_preferences.dart';
import '../services/theme_provider.dart';
import '../location_recommendation_page.dart';
import '../soil_recommendation_page.dart';
import '../professional_advisor_page.dart';
import '../government_schemes_page.dart';
import '../weather_forecast_page.dart';
import '../disease_detection_page.dart';
import '../market_analysis_page.dart';
import '../profit_loss_calculator_page.dart';
import '../language_selection_page.dart';

class SideMenuDrawer extends StatefulWidget {
  const SideMenuDrawer({super.key});

  @override
  State<SideMenuDrawer> createState() => _SideMenuDrawerState();
}

class _SideMenuDrawerState extends State<SideMenuDrawer> {
  String _userName = 'User';
  String? _imagePath;

  @override
  void initState() {
    super.initState();
    _loadUserProfile();
  }

  Future<void> _loadUserProfile() async {
    final data = await UserPreferences.getProfileData();
    setState(() {
      _userName = data['name'] ?? 'Sahaj Maniya';
      _imagePath = data['imagePath'];
    });
  }

  void _navigateToProfile() {
    Navigator.pop(context); // Close drawer
    Navigator.pushNamed(context, '/profile');
  }

  @override
  Widget build(BuildContext context) {
    return Drawer(
      backgroundColor: const Color(0xFFD4F3E8), // Light mint green color
      child: SafeArea(
        child: Column(
          children: [
            // Profile Header Section
            Container(
              padding: const EdgeInsets.all(20),
              child: Row(
                children: [
                  // Profile Avatar
                  GestureDetector(
                    onTap: _navigateToProfile,
                    child: CircleAvatar(
                      radius: 28,
                      backgroundColor: const Color(0xFF008575),
                      backgroundImage: _imagePath != null
                          ? FileImage(File(_imagePath!)) as ImageProvider
                          : null,
                      child: _imagePath == null
                          ? Text(
                              _userName.isNotEmpty
                                  ? _userName[0].toUpperCase()
                                  : 'U',
                              style: GoogleFonts.poppins(
                                fontSize: 24,
                                fontWeight: FontWeight.w600,
                                color: Colors.white,
                              ),
                            )
                          : null,
                    ),
                  ),
                  const SizedBox(width: 12),
                  // Profile Name and Edit Button
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _userName,
                          style: GoogleFonts.poppins(
                            fontSize: 18,
                            fontWeight: FontWeight.w600,
                            color: const Color(0xFF1A1A1A),
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 4),
                        GestureDetector(
                          onTap: _navigateToProfile,
                          child: Row(
                            children: [
                              Text(
                                'Edit profile',
                                style: GoogleFonts.poppins(
                                  fontSize: 14,
                                  color: const Color(0xFF1A1A1A),
                                ),
                              ),
                              const SizedBox(width: 4),
                              const Icon(
                                Icons.arrow_forward_ios,
                                size: 14,
                                color: Color(0xFF1A1A1A),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const Divider(color: Color(0xFFB8E6D5), thickness: 1, height: 1),

            // Menu Items List
            Expanded(
              child: ListView(
                padding: const EdgeInsets.symmetric(vertical: 8),
                children: [
                  _buildMenuItem(
                    icon: Icons.location_on_outlined,
                    title: 'Location Based Crops',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) =>
                              const LocationRecommendationPage(),
                        ),
                      );
                    },
                  ),
                  _buildMenuItem(
                    icon: Icons.grass_outlined,
                    title: 'Soil Based Crops',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) => const SoilRecommendationPage(),
                        ),
                      );
                    },
                  ),
                  _buildMenuItem(
                    icon: Icons.support_agent_outlined,
                    title: 'Professional Advisor',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) => const ProfessionalAdvisorPage(),
                        ),
                      );
                    },
                  ),
                  _buildMenuItem(
                    icon: Icons.account_balance_outlined,
                    title: 'Government Policies',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) => const GovernmentSchemesPage(),
                        ),
                      );
                    },
                  ),
                  _buildMenuItem(
                    icon: Icons.cloud_outlined,
                    title: 'Weather Forecast',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) => const WeatherForecastPage(),
                        ),
                      );
                    },
                  ),
                  _buildMenuItem(
                    icon: Icons.bug_report_outlined,
                    title: 'Disease Detection',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) => const DiseaseDetectionPage(),
                        ),
                      );
                    },
                  ),
                  _buildMenuItem(
                    icon: Icons.show_chart_outlined,
                    title: 'Market Analysis',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) => const MarketAnalysisPage(),
                        ),
                      );
                    },
                  ),
                  _buildMenuItem(
                    icon: Icons.calculate_outlined,
                    title: 'Profit/Loss Calculator',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (context) =>
                              const ProfitLossCalculatorPage(),
                        ),
                      );
                    },
                  ),
                  const Divider(
                    color: Color(0xFFB8E6D5),
                    thickness: 1,
                    indent: 16,
                    endIndent: 16,
                    height: 20,
                  ),
                  // Dark Mode / Light Mode Toggle with Switch
                  _buildThemeToggle(),
                  _buildMenuItem(
                    icon: Icons.language_outlined,
                    title: 'Select Language',
                    onTap: () {
                      Navigator.pop(context);
                      _showLanguageDialog();
                    },
                  ),
                  _buildMenuItem(
                    icon: Icons.info_outline,
                    title: 'Know About us',
                    onTap: () {
                      Navigator.pop(context);
                      _showAboutDialog();
                    },
                  ),
                  const Divider(
                    color: Color(0xFFB8E6D5),
                    thickness: 1,
                    indent: 16,
                    endIndent: 16,
                    height: 20,
                  ),
                  _buildMenuItem(
                    icon: Icons.logout_outlined,
                    title: 'Logout',
                    onTap: () {
                      Navigator.pop(context);
                      _showLogoutDialog();
                    },
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildThemeToggle() {
    return Consumer<ThemeProvider>(
      builder: (context, themeProvider, child) {
        return Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          child: Row(
            children: [
              Icon(
                themeProvider.isDarkMode
                    ? Icons.dark_mode_outlined
                    : Icons.light_mode_outlined,
                size: 24,
                color: const Color(0xFF008575),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Text(
                  'Light / Dark Mode',
                  style: GoogleFonts.poppins(
                    fontSize: 15,
                    fontWeight: FontWeight.w500,
                    color: const Color(0xFF1A1A1A),
                  ),
                ),
              ),
              Switch(
                value: themeProvider.isDarkMode,
                onChanged: (value) {
                  themeProvider.toggleTheme();
                },
                activeThumbColor: const Color(0xFF008575),
                activeTrackColor: const Color(0xFF008575).withOpacity(0.5),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildMenuItem({
    required IconData icon,
    required String title,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
        child: Row(
          children: [
            Icon(icon, size: 24, color: const Color(0xFF008575)),
            const SizedBox(width: 16),
            Expanded(
              child: Text(
                title,
                style: GoogleFonts.poppins(
                  fontSize: 15,
                  fontWeight: FontWeight.w500,
                  color: const Color(0xFF1A1A1A),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showLanguageDialog() {
    String selectedLanguage = 'English'; // You can load saved preference here

    showDialog(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setState) {
          return AlertDialog(
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
            ),
            title: Text(
              'Select Language',
              style: GoogleFonts.poppins(
                fontWeight: FontWeight.w600,
                color: const Color(0xFF008575),
              ),
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                _buildLanguageRadio('English', 'English', selectedLanguage, (
                  value,
                ) {
                  setState(() {
                    selectedLanguage = value!;
                  });
                }),
                _buildLanguageRadio('हिंदी', 'Hindi', selectedLanguage, (
                  value,
                ) {
                  setState(() {
                    selectedLanguage = value!;
                  });
                }),
                _buildLanguageRadio('मराठी', 'Marathi', selectedLanguage, (
                  value,
                ) {
                  setState(() {
                    selectedLanguage = value!;
                  });
                }),
              ],
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: Text(
                  'Cancel',
                  style: GoogleFonts.poppins(
                    color: Colors.grey,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              ElevatedButton(
                onPressed: () {
                  // TODO: Save language preference
                  // UserPreferences.saveLanguage(selectedLanguage);
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(
                        'Language changed to $selectedLanguage',
                        style: GoogleFonts.poppins(),
                      ),
                      backgroundColor: const Color(0xFF2BC24A),
                    ),
                  );
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF2BC24A),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
                child: Text(
                  'Apply',
                  style: GoogleFonts.poppins(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildLanguageRadio(
    String displayText,
    String value,
    String groupValue,
    Function(String?) onChanged,
  ) {
    return RadioListTile<String>(
      title: Text(
        displayText,
        style: GoogleFonts.poppins(fontSize: 15, fontWeight: FontWeight.w500),
      ),
      value: value,
      groupValue: groupValue,
      activeColor: const Color(0xFF008575),
      onChanged: onChanged,
    );
  }

  void _showAboutDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Text(
          'About FarmOps',
          style: GoogleFonts.poppins(
            fontWeight: FontWeight.w600,
            color: const Color(0xFF008575),
          ),
        ),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'FarmOps is your comprehensive agricultural assistant app designed to help farmers make informed decisions.',
                style: GoogleFonts.poppins(fontSize: 14),
              ),
              const SizedBox(height: 12),
              Text(
                'Features:',
                style: GoogleFonts.poppins(
                  fontWeight: FontWeight.w600,
                  fontSize: 14,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                '• Location-based crop recommendations\n'
                '• Soil analysis and suggestions\n'
                '• Weather forecasting\n'
                '• Disease detection\n'
                '• Market analysis\n'
                '• Professional advisory\n'
                '• Profit/Loss calculator\n'
                '• Government scheme information',
                style: GoogleFonts.poppins(fontSize: 13),
              ),
              const SizedBox(height: 12),
              Text(
                'Version: 1.0.0',
                style: GoogleFonts.poppins(fontSize: 12, color: Colors.grey),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text(
              'Close',
              style: GoogleFonts.poppins(
                color: const Color(0xFF008575),
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _showLogoutDialog() {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (BuildContext context) {
        return AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          title: Text(
            'Logout',
            style: GoogleFonts.poppins(
              fontWeight: FontWeight.w600,
              color: const Color(0xFF2BC24A),
            ),
          ),
          content: Text(
            'Are you sure you want to logout?',
            style: GoogleFonts.poppins(fontSize: 14),
          ),
          actions: <Widget>[
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
              },
              child: Text(
                'Cancel',
                style: GoogleFonts.poppins(
                  color: Colors.grey,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            ElevatedButton(
              onPressed: () async {
                Navigator.of(context).pop();

                // Clear user session
                await UserPreferences.clearUserSession();

                // Navigate to language selection page
                if (context.mounted) {
                  Navigator.of(context).pushAndRemoveUntil(
                    MaterialPageRoute(
                      builder: (context) => const LanguageSelectionPage(),
                    ),
                    (route) => false,
                  );
                }
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF2BC24A),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              child: Text(
                'Logout',
                style: GoogleFonts.poppins(
                  color: Colors.white,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}
