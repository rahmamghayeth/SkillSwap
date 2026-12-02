import 'package:flutter/material.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/core/utils/validators.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';

typedef SignupSubmitCallback = Future<void> Function({
  required String firstName,
  required String lastName,
  required String email,
  required String password,
  String? university,
  String? city,
});

class SignupForm extends StatefulWidget {
  const SignupForm({
    super.key,
    required this.onSubmit,
    required this.submitting,
    this.serverError,
    this.fieldErrors = const {},
  });

  final SignupSubmitCallback onSubmit;
  final bool submitting;
  final String? serverError;
  final Map<String, String> fieldErrors;

  @override
  State<SignupForm> createState() => _SignupFormState();
}

class _SignupFormState extends State<SignupForm> {
  final _formKey = GlobalKey<FormState>();
  final _firstNameController = TextEditingController();
  final _lastNameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  final _universityController = TextEditingController();
  final _cityController = TextEditingController();
  bool _obscurePassword = true;
  bool _acceptedTerms = false;

  @override
  void dispose() {
    _firstNameController.dispose();
    _lastNameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    _universityController.dispose();
    _cityController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) {
      return;
    }
    await widget.onSubmit(
      firstName: _firstNameController.text.trim(),
      lastName: _lastNameController.text.trim(),
      email: _emailController.text.trim(),
      password: _passwordController.text,
      university: _universityController.text.trim(),
      city: _cityController.text.trim(),
    );
  }

  InputDecoration _passwordDecoration(String label) {
    return InputDecoration(
      labelText: label,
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
              controller: _firstNameController,
              enabled: !widget.submitting,
              autofillHints: const [AutofillHints.givenName],
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(labelText: 'Prénom'),
              validator: (value) =>
                  widget.fieldErrors['firstName'] ?? validateRequiredName(value),
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _lastNameController,
              enabled: !widget.submitting,
              autofillHints: const [AutofillHints.familyName],
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(labelText: 'Nom'),
              validator: (value) =>
                  widget.fieldErrors['lastName'] ?? validateRequiredName(value),
            ),
            const SizedBox(height: 16),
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
              autofillHints: const [AutofillHints.newPassword],
              textInputAction: TextInputAction.next,
              decoration: _passwordDecoration('Mot de passe'),
              validator: (value) =>
                  widget.fieldErrors['password'] ?? validatePassword(value),
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _confirmPasswordController,
              enabled: !widget.submitting,
              obscureText: _obscurePassword,
              textInputAction: TextInputAction.next,
              decoration: _passwordDecoration('Confirmer le mot de passe'),
              validator: (value) => validatePasswordConfirmation(
                value,
                _passwordController.text,
              ),
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _universityController,
              enabled: !widget.submitting,
              autofillHints: const [AutofillHints.organizationName],
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(labelText: 'Université (facultatif)'),
              validator: validateUniversity,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _cityController,
              enabled: !widget.submitting,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              decoration: const InputDecoration(labelText: 'Ville (facultatif)'),
              validator: validateCity,
            ),
            const SizedBox(height: 8),
            FormField<bool>(
              initialValue: _acceptedTerms,
              validator: (value) => value == true
                  ? null
                  : "Vous devez accepter les conditions d'utilisation.",
              builder: (field) => Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CheckboxListTile(
                    value: _acceptedTerms,
                    onChanged: widget.submitting
                        ? null
                        : (value) {
                            setState(() => _acceptedTerms = value ?? false);
                            field.didChange(value);
                          },
                    controlAffinity: ListTileControlAffinity.leading,
                    contentPadding: EdgeInsets.zero,
                    title: const Text("J'accepte les conditions d'utilisation"),
                  ),
                  if (field.hasError)
                    Padding(
                      padding: const EdgeInsets.only(left: 12),
                      child: Text(
                        field.errorText!,
                        style: const TextStyle(color: AppColors.danger),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 16),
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
                  : const Text("Créer mon compte"),
            ),
          ],
        ),
      ),
    );
  }
}
