import 'dart:async';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/routing/app_router.dart';
import 'package:skillswap_mobile/core/storage/token_storage.dart';
import 'package:skillswap_mobile/core/theme/app_theme.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/providers/conversations_provider.dart';
import 'package:skillswap_mobile/services/auth_service.dart';
import 'package:skillswap_mobile/services/conversation_service.dart';
import 'package:skillswap_mobile/services/realtime_service.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final tokenStorage = TokenStorage();
  final apiClient = ApiClient(tokenStorage);
  final realtimeService = SocketRealtimeService(tokenStorage: tokenStorage);
  final authProvider = AuthProvider(
    authService: AuthService(apiClient),
    tokenStorage: tokenStorage,
    apiClient: apiClient,
  );
  unawaited(authProvider.init());
  runApp(SkillSwapApp(authProvider: authProvider, apiClient: apiClient, realtimeService: realtimeService));
}

class SkillSwapApp extends StatelessWidget {
  SkillSwapApp({
    super.key,
    required AuthProvider authProvider,
    required ApiClient apiClient,
    required RealtimeService realtimeService,
  })
      : _authProvider = authProvider,
        _apiClient = apiClient,
        _realtimeService = realtimeService,
        _router = AppRouter(authProvider, apiClient, realtimeService).router;

  final AuthProvider _authProvider;
  final ApiClient _apiClient;
  final RealtimeService _realtimeService;
  final GoRouter _router;

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider.value(value: _authProvider),
        Provider<RealtimeService>.value(value: _realtimeService),
        ChangeNotifierProxyProvider<AuthProvider, ConversationsProvider>(
          create: (_) => ConversationsProvider(ConversationService(_apiClient), realtime: _realtimeService),
          update: (_, auth, provider) {
            provider!.updateAuth(auth);
            return provider;
          },
        ),
      ],
      child: _RealtimeBinder(
        realtimeService: _realtimeService,
        child: MaterialApp.router(
          title: 'SkillSwap',
          debugShowCheckedModeBanner: false,
          theme: AppTheme.light,
          routerConfig: _router,
        ),
      ),
    );
  }
}

class _RealtimeBinder extends StatefulWidget {
  const _RealtimeBinder({required this.realtimeService, required this.child});

  final RealtimeService realtimeService;
  final Widget child;

  @override
  State<_RealtimeBinder> createState() => _RealtimeBinderState();
}

class _RealtimeBinderState extends State<_RealtimeBinder> with WidgetsBindingObserver {
  AuthProvider? _authProvider;
  StreamSubscription<void>? _suspendedSubscription;
  String? _userId;
  bool _resumed = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final authProvider = context.read<AuthProvider>();
    if (_authProvider == authProvider) return;
    _authProvider?.removeListener(_sync);
    _authProvider = authProvider..addListener(_sync);
    _suspendedSubscription ??= widget.realtimeService.suspended.listen((_) {
      unawaited(_authProvider?.markSuspended() ?? Future<void>.value());
    });
    _sync();
  }

  void _sync() {
    final auth = _authProvider;
    final isStudent = auth?.status == AuthStatus.authenticated && !(auth?.user?.isAdmin ?? true);
    final nextUserId = isStudent ? auth?.user?.id : null;
    if (!_resumed || !isStudent) {
      widget.realtimeService.disconnect();
      _userId = null;
      return;
    }
    if (_userId != nextUserId) {
      widget.realtimeService.disconnect();
      _userId = nextUserId;
    }
    unawaited(widget.realtimeService.connect());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _resumed = state == AppLifecycleState.resumed;
    _sync();
  }

  @override
  void dispose() {
    _authProvider?.removeListener(_sync);
    unawaited(_suspendedSubscription?.cancel() ?? Future<void>.value());
    widget.realtimeService.disconnect();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
