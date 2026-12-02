import 'package:flutter/material.dart';

class SkillCategoryOption {
  const SkillCategoryOption({
    required this.value,
    required this.label,
    required this.icon,
    required this.backgroundColor,
    required this.iconColor,
  });

  final String value;
  final String label;
  final IconData icon;
  final Color backgroundColor;
  final Color iconColor;
}

abstract final class SkillOptions {
  static const exchangeStatuses = <String, String>{
    'pending': 'En attente', 'accepted': 'Acceptée', 'rejected': 'Refusée',
    'cancelled': 'Annulée', 'completed': 'Terminée',
  };

  static const exchangeStatusColors = <String, ({Color background, Color? border, Color text})>{
    'pending': (background: Color(0xFFE0F0FF), border: Color(0xFF7AB7FF), text: Color(0xFF1C1917)),
    'accepted': (background: Color(0xFFE8F7D8), border: null, text: Color(0xFF1C1917)),
    'rejected': (background: Color(0xFFFEF2F2), border: Color(0xFFFECACA), text: Color(0xFFB91C1C)),
    'cancelled': (background: Color(0xFFF5F5F4), border: null, text: Color(0xFF57534E)),
    'completed': (background: Color(0xFFF0F8E8), border: null, text: Color(0xFF1C1917)),
  };
  static const types = <String, String>{
    'offered': 'Je propose',
    'wanted': 'Je cherche',
  };
  static const reportReasons = <String, String>{'spam': 'Spam', 'harassment': 'Harcèlement', 'inappropriate_content': 'Contenu inapproprié', 'fake_profile': 'Faux profil', 'other': 'Autre'};
  static const reportStatusLabels = <String, String>{'open': 'Ouvert', 'resolved': 'Résolu', 'dismissed': 'Rejeté'};
  static const reportStatusColors = <String, ({Color background, Color? border, Color text})>{
    'open': (background: Color(0xFFE0F0FF), border: Color(0xFF7AB7FF), text: Color(0xFF1C1917)),
    'resolved': (background: Color(0xFFE8F7D8), border: null, text: Color(0xFF1C1917)),
    'dismissed': (background: Color(0xFFF5F5F4), border: null, text: Color(0xFF57534E)),
  };

  static const levels = <String, String>{
    'beginner': 'Débutant',
    'intermediate': 'Intermédiaire',
    'advanced': 'Avancé',
    'expert': 'Expert',
  };

  static const days = <String, String>{
    'monday': 'Lundi',
    'tuesday': 'Mardi',
    'wednesday': 'Mercredi',
    'thursday': 'Jeudi',
    'friday': 'Vendredi',
    'saturday': 'Samedi',
    'sunday': 'Dimanche',
  };

  static const shortDays = <String, String>{
    'monday': 'Lun',
    'tuesday': 'Mar',
    'wednesday': 'Mer',
    'thursday': 'Jeu',
    'friday': 'Ven',
    'saturday': 'Sam',
    'sunday': 'Dim',
  };

  static const timeSlots = <String, String>{
    'morning': 'Matin',
    'afternoon': 'Après-midi',
    'evening': 'Soir',
    'flexible': 'Flexible',
  };

  static const categories = <SkillCategoryOption>[
    SkillCategoryOption(
      value: 'technology',
      label: 'Technologie',
      icon: Icons.laptop_rounded,
      backgroundColor: Color(0xFFDBEAFE),
      iconColor: Color(0xFF3B82F6),
    ),
    SkillCategoryOption(
      value: 'music',
      label: 'Musique',
      icon: Icons.music_note_rounded,
      backgroundColor: Color(0xFFF3E8FF),
      iconColor: Color(0xFFA855F7),
    ),
    SkillCategoryOption(
      value: 'languages',
      label: 'Langues',
      icon: Icons.translate_rounded,
      backgroundColor: Color(0xFFD1FAE5),
      iconColor: Color(0xFF10B981),
    ),
    SkillCategoryOption(
      value: 'art_design',
      label: 'Art & Design',
      icon: Icons.palette_rounded,
      backgroundColor: Color(0xFFFCE7F3),
      iconColor: Color(0xFFEC4899),
    ),
    SkillCategoryOption(
      value: 'sports',
      label: 'Sport',
      icon: Icons.fitness_center_rounded,
      backgroundColor: Color(0xFFFFEDD5),
      iconColor: Color(0xFFF97316),
    ),
    SkillCategoryOption(
      value: 'cooking',
      label: 'Cuisine',
      icon: Icons.restaurant_rounded,
      backgroundColor: Color(0xFFFEF9C3),
      iconColor: Color(0xFFCA8A04),
    ),
    SkillCategoryOption(
      value: 'sciences',
      label: 'Sciences',
      icon: Icons.science_rounded,
      backgroundColor: Color(0xFFCCFBF1),
      iconColor: Color(0xFF14B8A6),
    ),
    SkillCategoryOption(
      value: 'literature',
      label: 'Littérature',
      icon: Icons.menu_book_rounded,
      backgroundColor: Color(0xFFFEF3C7),
      iconColor: Color(0xFFF59E0B),
    ),
    SkillCategoryOption(
      value: 'other',
      label: 'Autres',
      icon: Icons.star_rounded,
      backgroundColor: Color(0xFFCFFAFE),
      iconColor: Color(0xFF06B6D4),
    ),
  ];

  static SkillCategoryOption category(String value) {
    return categories.firstWhere(
      (option) => option.value == value,
      orElse: () => categories.last,
    );
  }
}
