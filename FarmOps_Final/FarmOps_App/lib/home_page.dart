import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'services/theme_provider.dart';
import 'services/app_localizations.dart';
import 'widgets/bottom_nav_bar.dart';
import 'widgets/side_menu_drawer.dart';
import 'location_recommendation_page.dart';
import 'soil_recommendation_page.dart';
import 'professional_advisor_page.dart';
import 'weather_forecast_page.dart';
import 'market_analysis_page.dart';
import 'government_schemes_page.dart';
import 'disease_detection_page.dart';
import 'profit_loss_calculator_page.dart';

class HomePage extends StatefulWidget {
  final String mobileNumber;

  const HomePage({super.key, required this.mobileNumber});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  // Feature data with localized titles
  List<Map<String, dynamic>> _getFeatures(BuildContext context) {
    final loc = AppLocalizations.of(context);

    return [
      {
        'title': loc.locationBasedRecommendation,
        'image': 'assets/images/location_recommendation.png',
        'route': '/location-recommendation',
      },
      {
        'title': loc.soilBasedCropRecommendation,
        'image': 'assets/images/soil_recommendation.png',
        'route': '/soil-recommendation',
      },
      {
        'title': loc.professionalAdvisor,
        'image': 'assets/images/professional_advisor.png',
        'route': '/professional-advisor',
      },
      {
        'title': loc.governmentSchemes,
        'image': 'assets/images/government_schemes.png',
        'route': '/government-schemes',
      },
      {
        'title': loc.weatherForecast,
        'image': 'assets/images/weather_forecast.png',
        'route': '/weather-forecast',
      },
      {
        'title': loc.diseaseDetection,
        'image': 'assets/images/disease_detection.png',
        'route': '/disease-detection',
      },
      {
        'title': loc.marketAnalysis,
        'image': 'assets/images/market_analysis.png',
        'route': '/market-analysis',
      },
      {
        'title': loc.profitLossCalculator,
        'image': 'assets/images/profitloss_calculator.png',
        'route': '/profit-loss-calculator',
      },
    ];
  }

  void _onFeatureTap(String route, String title) {
    // Navigate to feature pages
    print('Navigate to: $route');

    if (route == '/location-recommendation') {
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (context) => const LocationRecommendationPage(),
        ),
      );
    } else if (route == '/soil-recommendation') {
      Navigator.of(context).push(
        MaterialPageRoute(builder: (context) => const SoilRecommendationPage()),
      );
    } else if (route == '/professional-advisor') {
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (context) => const ProfessionalAdvisorPage(),
        ),
      );
    } else if (route == '/weather-forecast') {
      Navigator.of(context).push(
        MaterialPageRoute(builder: (context) => const WeatherForecastPage()),
      );
    } else if (route == '/market-analysis') {
      Navigator.of(context).push(
        MaterialPageRoute(builder: (context) => const MarketAnalysisPage()),
      );
    } else if (route == '/government-schemes') {
      Navigator.of(context).push(
        MaterialPageRoute(builder: (context) => const GovernmentSchemesPage()),
      );
    } else if (route == '/disease-detection') {
      Navigator.of(context).push(
        MaterialPageRoute(builder: (context) => const DiseaseDetectionPage()),
      );
    } else if (route == '/profit-loss-calculator') {
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (context) => const ProfitLossCalculatorPage(),
        ),
      );
    } else {
      // Show coming soon for other features
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('$title - Coming Soon!', style: GoogleFonts.poppins()),
          backgroundColor: const Color(0xFF2BC24A),
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      endDrawer: const SideMenuDrawer(),
      body: SafeArea(
        child: Column(
          children: [
            // Header with logo centered and profile button on the right
            Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: 24.0,
                vertical: 20.0,
              ),
              child: Row(
                children: [
                  // Spacer on the left for symmetry
                  const SizedBox(width: 44),
                  // Logo in the center
                  Expanded(
                    child: Center(
                      child: Image.asset(
                        context.farmOpsLogo,
                        height: 100,
                        fit: BoxFit.contain,
                      ),
                    ),
                  ),
                  // Profile button on the right
                  Builder(
                    builder: (BuildContext context) {
                      return GestureDetector(
                        onTap: () {
                          Scaffold.of(context).openEndDrawer();
                        },
                        child: Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            shape: BoxShape.circle,
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withOpacity(0.1),
                                blurRadius: 8,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: const Icon(
                            Icons.person_outline,
                            color: Color(0xFF008575),
                            size: 24,
                          ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),

            // Features Grid
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20.0),
                child: GridView.builder(
                  padding: const EdgeInsets.only(bottom: 20),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    crossAxisSpacing: 16,
                    mainAxisSpacing: 16,
                    childAspectRatio: 0.95,
                  ),
                  itemCount: _getFeatures(context).length,
                  itemBuilder: (context, index) {
                    final features = _getFeatures(context);
                    return _buildFeatureCard(
                      features[index]['title'],
                      features[index]['image'],
                      features[index]['route'],
                    );
                  },
                ),
              ),
            ),

            // Bottom navigation bar
            _buildBottomNavBar(),
          ],
        ),
      ),
    );
  }

  Widget _buildFeatureCard(String title, String imagePath, String route) {
    return GestureDetector(
      onTap: () => _onFeatureTap(route, title),
      child: Container(
        decoration: BoxDecoration(
          color: const Color(0xFF008575), // Teal green color
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.15),
              blurRadius: 10,
              offset: const Offset(0, 4),
              spreadRadius: 1,
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(8.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              // Feature icon/image
              Flexible(
                child: Container(
                  constraints: const BoxConstraints(
                    maxHeight: 90,
                    maxWidth: 90,
                  ),
                  padding: const EdgeInsets.all(8),
                  child: Image.asset(imagePath, fit: BoxFit.contain),
                ),
              ),
              const SizedBox(height: 8),
              // Feature title
              Flexible(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 4.0),
                  child: Text(
                    title,
                    textAlign: TextAlign.center,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.poppins(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: Colors.white,
                      height: 1.2,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBottomNavBar() {
    return BottomNavBar(currentPage: 'home', mobileNumber: widget.mobileNumber);
  }
}
