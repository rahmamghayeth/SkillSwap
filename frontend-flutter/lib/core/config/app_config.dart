class AppConfig {
  // Android emulator: http://10.0.2.2:5000/api
  // iOS simulator: http://localhost:5000/api
  // Physical device: use your computer's LAN IP address.
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:5000/api',
  );

  static String get socketUrl => apiBaseUrl.endsWith('/api')
      ? apiBaseUrl.substring(0, apiBaseUrl.length - 4)
      : apiBaseUrl;
}
