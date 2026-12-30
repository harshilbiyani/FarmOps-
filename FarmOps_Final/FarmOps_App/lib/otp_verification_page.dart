import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:pinput/pinput.dart';
import 'dart:async';
import 'services/supabase_service.dart';
import 'services/user_preferences.dart';
import 'services/app_localizations.dart';
import 'home_page.dart';

class OtpVerificationPage extends StatefulWidget {
  final String mobileNumber;

  const OtpVerificationPage({super.key, required this.mobileNumber});

  @override
  State<OtpVerificationPage> createState() => _OtpVerificationPageState();
}

class _OtpVerificationPageState extends State<OtpVerificationPage> {
  final TextEditingController _otpController = TextEditingController();
  final FocusNode _otpFocusNode = FocusNode();

  int _remainingSeconds = 180; // 3 minutes
  Timer? _timer;
  bool _isResendEnabled = false;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _startTimer();
  }

  @override
  void dispose() {
    _otpController.dispose();
    _otpFocusNode.dispose();
    _timer?.cancel();
    super.dispose();
  }

  void _startTimer() {
    _remainingSeconds = 180;
    _isResendEnabled = false;
    _timer?.cancel();

    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      setState(() {
        if (_remainingSeconds > 0) {
          _remainingSeconds--;
        } else {
          _isResendEnabled = true;
          _timer?.cancel();
        }
      });
    });
  }

  String _formatTime(int seconds) {
    int minutes = seconds ~/ 60;
    int secs = seconds % 60;
    return '${minutes.toString().padLeft(1, '0')}:${secs.toString().padLeft(2, '0')}';
  }

  void _resendOtp() async {
    if (_isResendEnabled && !_isLoading) {
      final loc = AppLocalizations.of(context);
      setState(() {
        _isLoading = true;
      });

      try {
        // Send OTP via Supabase
        final result = await SupabaseService.signInWithPhone(
          widget.mobileNumber,
        );

        if (mounted) {
          setState(() {
            _isLoading = false;
          });

          if (result['success']) {
            // Clear OTP field
            _otpController.clear();

            // Restart timer
            _startTimer();

            _showSnackBar(
              '${loc.otpResent}${widget.mobileNumber}',
              isError: false,
            );
          } else {
            _showSnackBar(
              result['message'] ?? loc.failedResendOtp,
              isError: true,
            );
          }
        }
      } catch (e) {
        if (mounted) {
          setState(() {
            _isLoading = false;
          });
          _showSnackBar(loc.errorOccurred, isError: true);
        }
      }
    }
  }

  void _verifyOtp() async {
    final loc = AppLocalizations.of(context);
    String otp = _otpController.text.trim();

    if (otp.length != 6) {
      _showSnackBar(loc.enterCompleteOtp, isError: true);
      return;
    }

    setState(() {
      _isLoading = true;
    });

    try {
      // Verify OTP via Supabase
      final result = await SupabaseService.verifyOTP(
        phoneNumber: widget.mobileNumber,
        otp: otp,
      );

      if (mounted) {
        setState(() {
          _isLoading = false;
        });

        if (result['success']) {
          // Extract user and session data
          final user = result['user'];
          final session = result['session'];

          final String userId = user['id'] ?? '';
          final String phone = user['phone'] ?? '+91${widget.mobileNumber}';

          // Save user session with Supabase tokens
          await UserPreferences.saveUserSession(
            mobileNumber: widget.mobileNumber,
            userId: userId,
            accessToken: session?['access_token'],
            refreshToken: session?['refresh_token'],
            expiresAt: session?['expires_at'],
          );

          print('✅ User authenticated via Supabase');
          print('   User ID: $userId');
          print('   Phone: $phone');
          print('   Session saved with tokens');

          _showSnackBar(
            result['message'] ?? loc.loginSuccessful,
            isError: false,
          );

          // Navigate to home page
          await Future.delayed(const Duration(seconds: 1));
          if (mounted) {
            Navigator.of(context).pushAndRemoveUntil(
              MaterialPageRoute(
                builder: (context) =>
                    HomePage(mobileNumber: widget.mobileNumber),
              ),
              (route) => false, // Remove all previous routes
            );
          }
        } else {
          _showSnackBar(result['message'] ?? loc.invalidOtp, isError: true);
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
        _showSnackBar('An error occurred. Please try again.', isError: true);
        print('❌ Error verifying OTP: $e');
      }
    }
  }

  void _showSnackBar(String message, {required bool isError}) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message, style: GoogleFonts.poppins()),
        backgroundColor: isError ? Colors.red : const Color(0xFF2BC24A),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context);
    // Custom theme for Pinput
    final defaultPinTheme = PinTheme(
      width: 56,
      height: 56,
      textStyle: GoogleFonts.poppins(
        fontSize: 22,
        fontWeight: FontWeight.bold,
        color: const Color(0xFF000000),
      ),
      decoration: BoxDecoration(
        color: Colors.grey.shade100,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade300, width: 1.5),
      ),
    );

    final focusedPinTheme = defaultPinTheme.copyDecorationWith(
      border: Border.all(color: const Color(0xFF2BC24A), width: 2),
      borderRadius: BorderRadius.circular(12),
    );

    final submittedPinTheme = defaultPinTheme.copyWith(
      decoration: defaultPinTheme.decoration?.copyWith(
        color: const Color(0xFFE2FCE1),
        border: Border.all(color: const Color(0xFF2BC24A), width: 2),
      ),
    );

    return Scaffold(
      backgroundColor: const Color(0xFFE2FCE1),
      body: SafeArea(
        child: Column(
          children: [
            // Back button at top left
            Align(
              alignment: Alignment.topLeft,
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Container(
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
                  child: IconButton(
                    icon: const Icon(
                      Icons.arrow_back,
                      color: Color(0xFF000000),
                    ),
                    onPressed: () {
                      Navigator.of(context).pop();
                    },
                  ),
                ),
              ),
            ),

            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(horizontal: 24.0),
                child: Column(
                  children: [
                    const SizedBox(height: 20),

                    // OTP verification card
                    Container(
                      padding: const EdgeInsets.all(24),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withOpacity(0.1),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Column(
                        children: [
                          // Lock icon with animation
                          Container(
                            width: 100,
                            height: 100,
                            decoration: BoxDecoration(
                              color: const Color(0xFF2BC24A).withOpacity(0.1),
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.lock_outline,
                              size: 50,
                              color: Color(0xFF2BC24A),
                            ),
                          ),

                          const SizedBox(height: 24),

                          // Verification code heading
                          Text(
                            loc.verificationCode,
                            style: GoogleFonts.poppins(
                              fontSize: 24,
                              fontWeight: FontWeight.bold,
                              color: const Color(0xFF000000),
                            ),
                          ),

                          const SizedBox(height: 12),

                          // Instruction text with phone number
                          RichText(
                            textAlign: TextAlign.center,
                            text: TextSpan(
                              style: GoogleFonts.poppins(
                                fontSize: 14,
                                color: Colors.grey.shade600,
                                height: 1.5,
                              ),
                              children: [
                                TextSpan(text: '${loc.otpSentTo}\\n'),
                                TextSpan(
                                  text: '+91 ${widget.mobileNumber}',
                                  style: GoogleFonts.poppins(
                                    fontWeight: FontWeight.bold,
                                    color: const Color(0xFF2BC24A),
                                  ),
                                ),
                              ],
                            ),
                          ),

                          const SizedBox(height: 32),

                          // Pinput OTP input with smooth animation
                          Pinput(
                            controller: _otpController,
                            focusNode: _otpFocusNode,
                            length: 6,
                            defaultPinTheme: defaultPinTheme,
                            focusedPinTheme: focusedPinTheme,
                            submittedPinTheme: submittedPinTheme,
                            pinputAutovalidateMode:
                                PinputAutovalidateMode.onSubmit,
                            showCursor: true,
                            hapticFeedbackType: HapticFeedbackType.lightImpact,
                            onCompleted: (pin) {
                              // Auto-verify when 6 digits are entered
                              _verifyOtp();
                            },
                            cursor: Column(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                Container(
                                  margin: const EdgeInsets.only(bottom: 9),
                                  width: 22,
                                  height: 1,
                                  color: const Color(0xFF2BC24A),
                                ),
                              ],
                            ),
                          ),

                          const SizedBox(height: 24),

                          // Timer
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 16,
                              vertical: 8,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.grey.shade100,
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.timer_outlined,
                                  size: 18,
                                  color: _remainingSeconds > 30
                                      ? const Color(0xFF2BC24A)
                                      : Colors.red,
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  _formatTime(_remainingSeconds),
                                  style: GoogleFonts.poppins(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600,
                                    color: _remainingSeconds > 30
                                        ? const Color(0xFF2BC24A)
                                        : Colors.red,
                                  ),
                                ),
                              ],
                            ),
                          ),

                          const SizedBox(height: 16),

                          // Resend OTP button
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                loc.didntReceiveOtp,
                                style: GoogleFonts.poppins(
                                  fontSize: 14,
                                  color: Colors.grey.shade600,
                                ),
                              ),
                              GestureDetector(
                                onTap: _resendOtp,
                                child: Text(
                                  loc.resend,
                                  style: GoogleFonts.poppins(
                                    fontSize: 14,
                                    color: _isResendEnabled
                                        ? const Color(0xFF2BC24A)
                                        : Colors.grey.shade400,
                                    fontWeight: FontWeight.w600,
                                    decoration: _isResendEnabled
                                        ? TextDecoration.underline
                                        : null,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: 32),

                    // Verify button
                    SizedBox(
                      width: double.infinity,
                      height: 54,
                      child: ElevatedButton(
                        onPressed: _isLoading ? null : _verifyOtp,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF2BC24A),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                          elevation: 0,
                          disabledBackgroundColor: Colors.grey.shade400,
                        ),
                        child: _isLoading
                            ? const SizedBox(
                                width: 24,
                                height: 24,
                                child: CircularProgressIndicator(
                                  color: Colors.white,
                                  strokeWidth: 2.5,
                                ),
                              )
                            : Text(
                                loc.verifyContinue,
                                style: GoogleFonts.poppins(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w600,
                                  color: Colors.white,
                                ),
                              ),
                      ),
                    ),

                    const SizedBox(height: 40),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
