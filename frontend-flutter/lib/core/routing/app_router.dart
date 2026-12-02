import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/features/admin/dashboard/admin_home_screen.dart';
import 'package:skillswap_mobile/features/admin/users/screens/admin_users_screen.dart';
import 'package:skillswap_mobile/features/admin/reports/admin_reports_screen.dart';
import 'package:skillswap_mobile/features/admin/exchanges/admin_exchanges_screen.dart';
import 'package:skillswap_mobile/features/auth/screens/login_screen.dart';
import 'package:skillswap_mobile/features/auth/screens/signup_screen.dart';
import 'package:skillswap_mobile/features/auth/screens/suspended_screen.dart';
import 'package:skillswap_mobile/features/home/home_screen.dart';
import 'package:skillswap_mobile/features/student/dashboard/student_home_screen.dart';
import 'package:skillswap_mobile/features/student/discovery/discovery_screen.dart';
import 'package:skillswap_mobile/features/student/exchanges/exchanges_screen.dart';
import 'package:skillswap_mobile/features/student/matching/matching_screen.dart';
import 'package:skillswap_mobile/features/student/messaging/chat_screen.dart';
import 'package:skillswap_mobile/features/student/messaging/conversations_screen.dart';
import 'package:skillswap_mobile/features/student/profile/profile_screen.dart';
import 'package:skillswap_mobile/features/student/shell/student_shell.dart';
import 'package:skillswap_mobile/features/student/skills/my_skills_screen.dart';
import 'package:skillswap_mobile/features/student/skills/skill_form_screen.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/providers/admin_users_provider.dart';
import 'package:skillswap_mobile/providers/discovery_provider.dart';
import 'package:skillswap_mobile/providers/my_skills_provider.dart';
import 'package:skillswap_mobile/providers/matching_provider.dart';
import 'package:skillswap_mobile/providers/exchanges_provider.dart';
import 'package:skillswap_mobile/providers/chat_provider.dart';
import 'package:skillswap_mobile/providers/conversations_provider.dart';
import 'package:skillswap_mobile/providers/student_dashboard_provider.dart';
import 'package:skillswap_mobile/providers/admin_dashboard_provider.dart';
import 'package:skillswap_mobile/providers/admin_reports_provider.dart';
import 'package:skillswap_mobile/providers/admin_exchanges_provider.dart';
import 'package:skillswap_mobile/services/admin_service.dart';
import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/services/skill_service.dart';
import 'package:skillswap_mobile/services/user_service.dart';
import 'package:skillswap_mobile/services/matching_service.dart';
import 'package:skillswap_mobile/services/exchange_service.dart';
import 'package:skillswap_mobile/services/message_service.dart';
import 'package:skillswap_mobile/services/realtime_service.dart';
import 'package:skillswap_mobile/services/dashboard_service.dart';
import 'package:skillswap_mobile/services/review_service.dart';
import 'package:skillswap_mobile/services/report_service.dart';
import 'package:skillswap_mobile/widgets/common/loading_view.dart';

class AppRouter {
  AppRouter(this._authProvider, ApiClient apiClient, this._realtime)
      : _apiClient = apiClient,
        _skillService = SkillService(apiClient),
        _userService = UserService(apiClient),
        _discoveryProvider = DiscoveryProvider(SkillService(apiClient)),
        _matchingProvider = MatchingProvider(MatchingService(apiClient)),
        _mySkillsProvider = MySkillsProvider(SkillService(apiClient));

  final AuthProvider _authProvider;
  final ApiClient _apiClient;
  final RealtimeService _realtime;
  final SkillService _skillService;
  final UserService _userService;
  final DiscoveryProvider _discoveryProvider;
  final MatchingProvider _matchingProvider;
  final MySkillsProvider _mySkillsProvider;
  final _rootNavigatorKey = GlobalKey<NavigatorState>();

  late final GoRouter router = GoRouter(
    navigatorKey: _rootNavigatorKey,
    initialLocation: '/splash',
    refreshListenable: _authProvider,
    redirect: _redirect,
    routes: [
      GoRoute(
        path: '/splash',
        builder: (context, state) => const Scaffold(body: LoadingView()),
      ),
      GoRoute(path: '/', builder: (context, state) => const HomeScreen()),
      GoRoute(
        path: '/login',
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: '/signup',
        builder: (context, state) => const SignupScreen(),
      ),
      GoRoute(
        path: '/suspended',
        builder: (context, state) => const SuspendedScreen(),
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) => MultiProvider(
          providers: [
            ChangeNotifierProvider.value(value: _discoveryProvider),
            ChangeNotifierProvider.value(value: _mySkillsProvider),
            ChangeNotifierProvider.value(value: _matchingProvider),
            Provider.value(value: _userService),
            Provider.value(value: _apiClient),
            Provider(create: (_) => ReviewService(_apiClient)),
            Provider(create: (_) => ReportService(_apiClient)),
            ChangeNotifierProvider(create: (_) => StudentDashboardProvider(DashboardService(_apiClient))..load()),
          ],
          child: StudentShell(navigationShell: navigationShell),
        ),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/app', builder: (context, state) => const StudentHomeScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/app/discover', builder: (context, state) => const DiscoveryScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/app/matching', builder: (context, state) => const MatchingScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/app/skills', builder: (context, state) => const MySkillsScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/app/profile',
                builder: (context, state) => ProfileScreen(userService: _userService),
              ),
            ],
          ),
        ],
      ),
      GoRoute(
        path: '/app/exchanges',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => MultiProvider(
          providers: [
            ChangeNotifierProvider(create: (_) => ExchangesProvider(ExchangeService(_apiClient))),
            Provider.value(value: _userService),
            Provider.value(value: _apiClient),
            Provider(create: (_) => ReviewService(_apiClient)),
            Provider(create: (_) => ReportService(_apiClient)),
          ],
          child: const ExchangesScreen(),
        ),
      ),
      GoRoute(
        path: '/app/messages',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => MultiProvider(
          providers: [Provider.value(value: _userService)],
          child: const ConversationsScreen(),
        ),
      ),
      GoRoute(
        path: '/app/messages/:conversationId',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) {
          final conversationId = state.pathParameters['conversationId'] ?? '';
          return MultiProvider(
            providers: [
              Provider.value(value: _userService),
              ChangeNotifierProvider(
                create: (context) => ChatProvider(
                  conversationId: conversationId,
                  currentUserId: _authProvider.user?.id ?? '',
                  service: MessageService(_apiClient),
                  conversationsProvider: context.read<ConversationsProvider>(),
                  realtime: _realtime,
                ),
              ),
            ],
            child: ChatScreen(conversationId: conversationId),
          );
        },
      ),
      GoRoute(
        path: '/app/skills/new',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => ChangeNotifierProvider.value(
          value: _mySkillsProvider,
          child: SkillFormScreen(service: _skillService),
        ),
      ),
      GoRoute(
        path: '/app/skills/:id/edit',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => ChangeNotifierProvider.value(
          value: _mySkillsProvider,
          child: SkillFormScreen(
            service: _skillService,
            skillId: state.pathParameters['id'],
          ),
        ),
      ),
      GoRoute(
        path: '/admin',
        builder: (context, state) => ChangeNotifierProvider(create: (_) => AdminDashboardProvider(AdminService(_apiClient))..load(), child: const AdminHomeScreen()),
      ),
      GoRoute(path: '/admin/reports', builder: (context, state) => MultiProvider(providers:[Provider(create:(_)=>AdminService(_apiClient)),ChangeNotifierProvider(create: (_) => AdminReportsProvider(AdminService(_apiClient))..load())], child: const AdminReportsScreen())),
      GoRoute(path: '/admin/exchanges', builder: (context, state) => ChangeNotifierProvider(create: (_) => AdminExchangesProvider(AdminService(_apiClient))..load(), child: const AdminExchangesScreen())),
      GoRoute(
        path: '/admin/users',
        builder: (context, state) => ChangeNotifierProvider(
          create: (_) => AdminUsersProvider(AdminService(_apiClient))..load(),
          child: const AdminUsersScreen(),
        ),
      ),
    ],
  );

  String? _redirect(BuildContext context, GoRouterState state) {
    final path = state.uri.path;
    if (_authProvider.status == AuthStatus.loading) {
      return path == '/splash' ? null : '/splash';
    }
    if (_authProvider.suspended) {
      return path == '/suspended' ? null : '/suspended';
    }
    if (_authProvider.status == AuthStatus.anonymous) {
      if (path.startsWith('/app') || path.startsWith('/admin')) {
        return '/login';
      }
      if (path == '/splash') {
        return '/';
      }
      return null;
    }

    final isAdmin = _authProvider.user?.isAdmin ?? false;
    final home = isAdmin ? '/admin' : '/app';
    if (path == '/splash' ||
        path == '/' ||
        path == '/login' ||
        path == '/signup' ||
        path == '/suspended') {
      return home;
    }
    if (path.startsWith('/admin') && !isAdmin) {
      return '/app';
    }
    if (isAdmin && path.startsWith('/app/messages')) {
      return '/admin';
    }
    return null;
  }
}
