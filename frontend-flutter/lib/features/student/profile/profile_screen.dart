import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/widgets/common/messages_action.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/core/utils/api_messages.dart';
import 'package:skillswap_mobile/core/utils/validators.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/services/user_service.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key, required this.userService});

  final UserService userService;

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _firstNameController;
  late final TextEditingController _lastNameController;
  late final TextEditingController _emailController;
  late final TextEditingController _universityController;
  late final TextEditingController _cityController;
  late final TextEditingController _bioController;
  late final TextEditingController _pictureController;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final user = context.read<AuthProvider>().user;
    _firstNameController = TextEditingController(text: user?.firstName ?? '');
    _lastNameController = TextEditingController(text: user?.lastName ?? '');
    _emailController = TextEditingController(text: user?.email ?? '');
    _universityController = TextEditingController(text: user?.university ?? '');
    _cityController = TextEditingController(text: user?.city ?? '');
    _bioController = TextEditingController(text: user?.bio ?? '');
    _pictureController = TextEditingController(text: user?.profilePicture ?? '');
  }

  Future<void> _save() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final user = await widget.userService.updateMe({
        'firstName': _firstNameController.text.trim(),
        'lastName': _lastNameController.text.trim(),
        'university': _universityController.text.trim(),
        'city': _cityController.text.trim(),
        'bio': _bioController.text.trim(),
        'profilePicture': _pictureController.text.trim(),
      });
      if (!mounted) return;
      context.read<AuthProvider>().updateUser(user);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profil mis à jour.')),
      );
    } on ApiException catch (exception) {
      if (mounted) setState(() => _error = skillApiMessage(exception));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  void dispose() {
    _firstNameController.dispose();
    _lastNameController.dispose();
    _emailController.dispose();
    _universityController.dispose();
    _cityController.dispose();
    _bioController.dispose();
    _pictureController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final initials = '${user?.firstName.isNotEmpty == true ? user!.firstName[0] : ''}${user?.lastName.isNotEmpty == true ? user!.lastName[0] : ''}'.toUpperCase();
    final picture = _pictureController.text.trim();
    return Scaffold(
      appBar: AppBar(title: const Text('Profil'), actions: const [MessagesAction()]),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Center(
              child: ClipOval(
                child: SizedBox(
                  width: 96,
                  height: 96,
                  child: picture.isEmpty
                      ? _AvatarFallback(initials: initials)
                      : Image.network(
                          picture,
                          fit: BoxFit.cover,
                          errorBuilder: (context, error, stackTrace) => _AvatarFallback(initials: initials),
                        ),
                ),
              ),
            ),
            const SizedBox(height: 20),
            if (_error != null) ...[
              ErrorBanner(message: _error!),
              const SizedBox(height: 16),
            ],
            TextFormField(
              controller: _firstNameController,
              maxLength: 60,
              validator: validateRequiredName,
              decoration: const InputDecoration(labelText: 'Prénom'),
            ),
            TextFormField(
              controller: _lastNameController,
              maxLength: 60,
              validator: validateRequiredName,
              decoration: const InputDecoration(labelText: 'Nom'),
            ),
            TextFormField(
              controller: _emailController,
              readOnly: true,
              decoration: const InputDecoration(labelText: 'E-mail'),
            ),
            const SizedBox(height: 8),
            TextFormField(
              controller: _universityController,
              maxLength: 120,
              validator: validateUniversity,
              decoration: const InputDecoration(labelText: 'Université'),
            ),
            TextFormField(
              controller: _cityController,
              maxLength: 80,
              validator: validateCity,
              decoration: const InputDecoration(labelText: 'Ville'),
            ),
            TextFormField(
              controller: _bioController,
              minLines: 3,
              maxLines: 5,
              maxLength: 500,
              decoration: const InputDecoration(labelText: 'Biographie'),
              validator: (value) => value != null && value.trim().length > 500
                  ? 'Ce champ ne peut pas dépasser 500 caractères.'
                  : null,
            ),
            TextFormField(
              controller: _pictureController,
              maxLength: 500,
              validator: validateProfilePictureUrl,
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(labelText: 'URL de la photo de profil'),
            ),
            const SizedBox(height: 8),
            FilledButton(
              onPressed: _saving ? null : _save,
              child: _saving
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                  : const Text('Enregistrer'),
            ),
            const SizedBox(height: 20),
            OutlinedButton.icon(
              onPressed: _saving ? null : () => context.read<AuthProvider>().logout(),
              icon: const Icon(Icons.logout_rounded),
              label: const Text('Déconnexion'),
            ),
          ],
        ),
      ),
    );
  }
}

class _AvatarFallback extends StatelessWidget {
  const _AvatarFallback({required this.initials});

  final String initials;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: AppColors.brandTint,
      child: Center(
        child: Text(
          initials.isEmpty ? '?' : initials,
          style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800),
        ),
      ),
    );
  }
}
