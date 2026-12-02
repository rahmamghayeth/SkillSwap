import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/features/auth/widgets/signup_form.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/widgets/common/app_logo.dart';

class SignupScreen extends StatefulWidget {
  const SignupScreen({super.key});

  @override
  State<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends State<SignupScreen> {
  bool _submitting = false;
  String? _serverError;
  Map<String, String> _fieldErrors = const {};

  Future<void> _submit({
    required String firstName,
    required String lastName,
    required String email,
    required String password,
    String? university,
    String? city,
  }) async {
    setState(() {
      _submitting = true;
      _serverError = null;
      _fieldErrors = const {};
    });
    try {
      await context.read<AuthProvider>().register(
            firstName: firstName,
            lastName: lastName,
            email: email,
            password: password,
            university: university,
            city: city,
          );
    } on ApiException catch (error) {
      if (mounted) {
        _showApiError(error);
      }
    } finally {
      if (mounted) {
        setState(() => _submitting = false);
      }
    }
  }

  void _showApiError(ApiException error) {
    if (error.code == 'VALIDATION_ERROR') {
      final fields = <String, String>{
        for (final fieldError in error.errors)
          if (fieldError.field.isNotEmpty) fieldError.field: fieldError.message,
      };
      setState(() {
        _fieldErrors = fields;
        _serverError = fields.isEmpty ? error.message : null;
      });
      return;
    }

    String? fieldError;
    final String message;
    switch (error.code) {
      case 'EMAIL_TAKEN':
        fieldError = 'Cette adresse e-mail est déjà utilisée.';
        message = '';
        break;
      case 'INVALID_CREDENTIALS':
        message = 'E-mail ou mot de passe incorrect.';
      case 'ACCOUNT_SUSPENDED':
        message = 'Votre compte est suspendu.';
      case 'RATE_LIMITED':
        message = 'Trop de tentatives. Réessayez dans quelques minutes.';
      case 'NETWORK_ERROR':
        message = 'Impossible de joindre le serveur.';
      default:
        message = 'Une erreur est survenue. Réessayez.';
    }
    setState(() {
      _fieldErrors = fieldError == null ? const {} : {'email': fieldError};
      _serverError = fieldError == null ? message : null;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const AppLogo(),
                  const SizedBox(height: 40),
                  Text(
                    'Créez votre compte',
                    style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                  ),
                  const SizedBox(height: 8),
                  const Text('Commencez à apprendre et partager vos compétences.'),
                  const SizedBox(height: 32),
                  SignupForm(
                    onSubmit: _submit,
                    submitting: _submitting,
                    serverError: _serverError,
                    fieldErrors: _fieldErrors,
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Text('Déjà inscrit ?'),
                      TextButton(
                        onPressed: () => context.go('/login'),
                        child: const Text('Se connecter'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
