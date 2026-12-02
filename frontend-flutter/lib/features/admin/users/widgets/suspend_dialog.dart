import 'package:flutter/material.dart';

Future<(bool confirmed, String? reason)> showSuspendDialog(BuildContext context) async {
  final controller = TextEditingController();
  final result = await showDialog<bool>(
    context: context,
    builder: (dialogContext) => AlertDialog(
      title: const Text('Suspendre ce compte ?'),
      content: TextField(
        controller: controller,
        maxLength: 300,
        maxLines: 3,
        decoration: const InputDecoration(labelText: 'Motif (facultatif)'),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(dialogContext, false),
          child: const Text('Annuler'),
        ),
        FilledButton(
          onPressed: () => Navigator.pop(dialogContext, true),
          child: const Text('Suspendre'),
        ),
      ],
    ),
  );
  final reason = controller.text.trim();
  controller.dispose();
  return (result == true, reason.isEmpty ? null : reason);
}

Future<bool> showReactivateDialog(BuildContext context) async {
  return await showDialog<bool>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('Réactiver ce compte ?'),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('Annuler'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              child: const Text('Réactiver'),
            ),
          ],
        ),
      ) ??
      false;
}
