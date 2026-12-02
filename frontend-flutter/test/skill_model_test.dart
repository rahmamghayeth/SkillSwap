import 'package:flutter_test/flutter_test.dart';
import 'package:skillswap_mobile/core/utils/validators.dart';
import 'package:skillswap_mobile/models/skill.dart';

void main() {
  group('Skill', () {
    test('parses a skill with owner and availability', () {
      final skill = Skill.fromJson({
        'id': 'skill-1',
        'userId': 'user-1',
        'name': 'Flutter',
        'title': 'Je propose des bases Flutter',
        'description': 'Widgets et état.',
        'category': 'technology',
        'type': 'offered',
        'level': 'intermediate',
        'exchangeInReturn': 'Conversation en anglais',
        'availability': {'days': ['monday', 'friday'], 'timeSlot': 'evening'},
        'owner': {'id': 'user-1', 'firstName': 'Ada', 'lastName': 'Lovelace', 'city': 'Tunis'},
      });

      expect(skill.owner?.fullName, 'Ada Lovelace');
      expect(skill.availability?.days, ['monday', 'friday']);
      expect(skill.availability?.timeSlot, 'evening');
    });

    test('parses a skill without optional owner or availability', () {
      final skill = Skill.fromJson({
        'id': 'skill-2',
        'userId': 'user-2',
        'name': 'Guitare',
        'title': 'Cours de guitare',
        'category': 'music',
        'type': 'wanted',
      });

      expect(skill.owner, isNull);
      expect(skill.availability, isNull);
    });

    test('creates a reusable payload', () {
      const skill = Skill(
        id: 'skill-1',
        userId: 'user-1',
        name: 'Flutter',
        title: 'Je propose Flutter',
        description: 'Découverte',
        category: 'technology',
        type: 'offered',
        level: 'beginner',
        availability: Availability(days: ['monday'], timeSlot: 'morning'),
      );

      final payload = skill.toPayload();
      expect(payload['name'], 'Flutter');
      expect(payload['type'], 'offered');
      expect(payload['availability'], {'days': ['monday'], 'timeSlot': 'morning'});
      expect(skill.toPayload(includeType: false).containsKey('type'), isFalse);
    });
  });

  group('skill step validators', () {
    test('validates title, name, description, and category', () {
      expect(validateSkillTitle('Un titre'), isNull);
      expect(validateSkillTitle(''), isNotNull);
      expect(validateSkillTitle(List.filled(121, 'a').join()), isNotNull);
      expect(validateSkillName('Python'), isNull);
      expect(validateSkillName(''), isNotNull);
      expect(validateSkillDescription(List.filled(1000, 'a').join()), isNull);
      expect(validateSkillDescription(List.filled(1001, 'a').join()), isNotNull);
      expect(validateSkillCategory('technology'), isNull);
      expect(validateSkillCategory(null), isNotNull);
    });
  });
}
