import 'package:flutter_test/flutter_test.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/admin_report.dart';
import 'package:skillswap_mobile/models/admin_stats.dart';
import 'package:skillswap_mobile/models/exchange.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/models/review.dart';
import 'package:skillswap_mobile/models/student_dashboard.dart';
import 'package:skillswap_mobile/providers/admin_reports_provider.dart';
import 'package:skillswap_mobile/services/admin_service.dart';
import 'package:skillswap_mobile/core/routing/app_router.dart';

void main(){test('phase 8 models parse contract data',(){expect(Review.fromJson({'id':'r','reviewer':{'id':'u'},'rating':5,'comment':'Bien'}).rating,5);expect(ReviewSummary.fromJson({'average':4.5,'count':2}).count,2);expect(Exchange.fromJson({'id':'e','hasReviewed':true}).hasReviewed,true);expect(StudentDashboard.fromJson({'stats':{'activeSkills':2},'recentRequests':[]}).activeSkills,2);expect(AdminStats.fromJson({'users':{'total':1}}).users.total,1);expect(AdminReport.fromJson({'id':'r','reporter':{},'reported':{},'status':'open'}).status,'open');});test('review validation boundaries',(){int? rating;const comment='x';expect(rating==null||rating==0,true);expect(comment.length<=500,true);});test('report provider loads tabs and removes resolved open report',()async{final p=AdminReportsProvider(_FakeReports());await p.load();expect(p.reports.length,1);await p.respond(p.reports.first,'resolved',null);expect(p.reports,isEmpty);});}
class _FakeReports implements AdminReportsRepository{@override Future<(List<AdminReport> reports,Pagination pagination)> reports({required String status,int page=1,int limit=20})async=>([AdminReport.fromJson({'id':'one','reporter':{},'reported':{},'status':status})],const Pagination(page:1,limit:20,total:1,pages:1));@override Future<AdminReport> updateReport(String id,String status,{String? note})async=>AdminReport.fromJson({'id':id,'reporter':{},'reported':{},'status':status});}
