class Pagination {
  const Pagination({
    required this.page,
    required this.limit,
    required this.total,
    required this.pages,
  });

  final int page;
  final int limit;
  final int total;
  final int pages;

  factory Pagination.fromJson(Map<dynamic, dynamic> json) {
    return Pagination(
      page: _number(json['page'], 1),
      limit: _number(json['limit'], 20),
      total: _number(json['total'], 0),
      pages: _number(json['pages'], 1),
    );
  }

  static int _number(dynamic value, int fallback) {
    return value is num ? value.toInt() : int.tryParse('$value') ?? fallback;
  }
}
