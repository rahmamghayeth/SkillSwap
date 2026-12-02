import 'package:flutter/material.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/core/utils/validators.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';

typedef LoginSubmitCallback = Future<void> Function(
  String email,
  String password,
);

class LoginForm extends StatefulWidget {
  const LoginForm({
    super.key,
    required this.onSubmit,
    required this.submitting,
    this.serverError,
    this.fieldErrors = const {},
  });

  final LoginSubmitCallback onSubmit;
  final bool submitting;
  final String? serverError;
  final Map<String, String> fieldErrors;

  @override
  State<LoginForm> createState() => _LoginFormState();
}

class _LoginFormState extends State<LoginForm> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) {
      return;
    }
    await widget.onSubmit(
      _emailController.text.trim(),
      _passwordController.text,
    );
  }

  @override
  Widget build(BuildContext context) {
    return AutofillGroup(
      child: Form(
        key: _formKey,
        autovalidateMode: AutovalidateMode.onUserInteraction,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (widget.serverError case final error?) ...[
              ErrorBanner(message: error),
              const SizedBox(height: 16),
            ],
            TextFormField(
              controller: _emailController,
              enabled: !widget.submitting,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(labelText: 'Adresse e-mail'),
              validator: (value) =>
                  widget.fieldErrors['email'] ?? validateEmail(value),
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _passwordController,
              enabled: !widget.submitting,
              obscureText: _obscurePassword,
              autofillHints: const [AutofillHints.password],
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              decoration: InputDecoration(
                labelText: 'Mot de passe',
                suffixIcon: IconButton(
                  tooltip: _obscurePassword
                      ? 'Afficher le mot de passe'
                      : 'Masquer le mot de passe',
                  onPressed: widget.submitting
                      ? null
                      : () => setState(() => _obscurePassword = !_obscurePassword),
                  icon: Icon(
                    _obscurePassword
                        ? Icons.visibility_outlined
                        : Icons.visibility_off_outlined,
                  ),
                ),
              ),
              validator: (value) =>
                  widget.fieldErrors['password'] ?? validatePassword(value),
            ),
            const SizedBox(height: 24),
            FilledButton(
              onPressed: widget.submitting ? null : _submit,
              child: widget.submitting
                  ? const SizedBox(
                      height: 20,
                      width: 20,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: AppColors.ink,
                      ),
                    )
                  : const Text('Se connecter'),
            ),
          ],
        ),
      ),
    );
  }
}
