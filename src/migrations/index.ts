import * as migration_20260630_140133 from './20260630_140133';
import * as migration_20260703_120000 from './20260703_120000';
import * as migration_20260727_143415 from './20260727_143415';
import * as migration_20260727_152413 from './20260727_152413';
import * as migration_20260728_101356 from './20260728_101356';
import * as migration_20260728_103238 from './20260728_103238';
import * as migration_20260728_115850_remove_provider_verification from './20260728_115850_remove_provider_verification';
import * as migration_20260728_123112 from './20260728_123112';
import * as migration_20260728_124953 from './20260728_124953';
import * as migration_20260812_091846 from './20260812_091846';
import * as migration_20260814_brand_accent_color from './20260814_brand_accent_color';
import * as migration_20260824_124554_blissify_2 from './20260824_124554_blissify_2';
import * as migration_20260826_partner_ultimate_course_features from './20260826_partner_ultimate_course_features';
import * as migration_20260924_trainer_social_tiktok from './20260924_trainer_social_tiktok';
import * as migration_20260925_pricing_remove_branding from './20260925_pricing_remove_branding';
import * as migration_20260925_taxonomy_to_client_list from './20260925_taxonomy_to_client_list';
import * as migration_20260925_trainer_location_country from './20260925_trainer_location_country';
import * as migration_20261014_copy_wellnessopleidingen from './20261014_copy_wellnessopleidingen';
import * as migration_20261029_unpin_homepage_courses from './20261029_unpin_homepage_courses';
import * as migration_20261029_unpublish_test_course from './20261029_unpublish_test_course';
import * as migration_20261029_brand_values from './20261029_brand_values';
import * as migration_20261029_legal_pages from './20261029_legal_pages';
import * as migration_20261029_pricing_copy from './20261029_pricing_copy';
import * as migration_20261029_vacancies from './20261029_vacancies';
import * as migration_20261029_vacancies_apply from './20261029_vacancies_apply';
import * as migration_20261029_demo_vacancies from './20261029_demo_vacancies';
import * as migration_20261029_workspaces from './20261029_workspaces';
import * as migration_20261029_demo_workspaces from './20261029_demo_workspaces';
import * as migration_20261029_homepage_copy from './20261029_homepage_copy';
import * as migration_20261104_invoices_billing from './20261104_invoices_billing';
import * as migration_20261113_round4_options from './20261113_round4_options';
import * as migration_20261116_vacancy_comp_basis from './20261116_vacancy_comp_basis';
import * as migration_20261116_new_prices from './20261116_new_prices';
import * as migration_20261116_course_kinds from './20261116_course_kinds';
import * as migration_20261117_homepage_products from './20261117_homepage_products';
import * as migration_20261117_branding_course_banner from './20261117_branding_course_banner';
import * as migration_20261123_discount_codes from './20261123_discount_codes';
import * as migration_20261204_workspace_rent_vat from './20261204_workspace_rent_vat';
import * as migration_20261215_brand_reviews from './20261215_brand_reviews';
import * as migration_20261203_leads_registrations_events from './20261203_leads_registrations_events';
import * as migration_20261014_type_drives_lesvorm from './20261014_type_drives_lesvorm';
import * as migration_20261014_trainer_cover_image from './20261014_trainer_cover_image';
import * as migration_20261014_collaborations from './20261014_collaborations';
import * as migration_20261014_certifications from './20261014_certifications';
import * as migration_20261014_course_location_country from './20261014_course_location_country';
import * as migration_20261014_level_into_target_audience from './20261014_level_into_target_audience';
import * as migration_20261014_practical_drop_online_praktijk from './20261014_practical_drop_online_praktijk';
import * as migration_20261014_target_audience_three_levels from './20261014_target_audience_three_levels';
import * as migration_20261013_pricing_remove_product_launch from './20261013_pricing_remove_product_launch';
import * as migration_20261013_duration_unit_modules from './20261013_duration_unit_modules';
import * as migration_20261013_remove_kleine_groepen from './20261013_remove_kleine_groepen';
import * as migration_20260925_trainer_collaborating_brands from './20260925_trainer_collaborating_brands';
import * as migration_20261222_weekly_report from './20261222_weekly_report';

export const migrations = [
  {
    up: migration_20260630_140133.up,
    down: migration_20260630_140133.down,
    name: '20260630_140133',
  },
  {
    up: migration_20260703_120000.up,
    down: migration_20260703_120000.down,
    name: '20260703_120000',
  },
  {
    up: migration_20260727_143415.up,
    down: migration_20260727_143415.down,
    name: '20260727_143415',
  },
  {
    up: migration_20260727_152413.up,
    down: migration_20260727_152413.down,
    name: '20260727_152413',
  },
  {
    up: migration_20260728_101356.up,
    down: migration_20260728_101356.down,
    name: '20260728_101356',
  },
  {
    up: migration_20260728_103238.up,
    down: migration_20260728_103238.down,
    name: '20260728_103238',
  },
  {
    up: migration_20260728_115850_remove_provider_verification.up,
    down: migration_20260728_115850_remove_provider_verification.down,
    name: '20260728_115850_remove_provider_verification',
  },
  {
    up: migration_20260728_123112.up,
    down: migration_20260728_123112.down,
    name: '20260728_123112',
  },
  {
    up: migration_20260728_124953.up,
    down: migration_20260728_124953.down,
    name: '20260728_124953',
  },
  {
    up: migration_20260812_091846.up,
    down: migration_20260812_091846.down,
    name: '20260812_091846',
  },
  {
    up: migration_20260814_brand_accent_color.up,
    down: migration_20260814_brand_accent_color.down,
    name: '20260814_brand_accent_color',
  },
  {
    up: migration_20260824_124554_blissify_2.up,
    down: migration_20260824_124554_blissify_2.down,
    name: '20260824_124554_blissify_2'
  },
  {
    up: migration_20260826_partner_ultimate_course_features.up,
    down: migration_20260826_partner_ultimate_course_features.down,
    name: '20260826_partner_ultimate_course_features',
  },
  {
    up: migration_20260924_trainer_social_tiktok.up,
    down: migration_20260924_trainer_social_tiktok.down,
    name: '20260924_trainer_social_tiktok',
  },
  {
    up: migration_20260925_pricing_remove_branding.up,
    down: migration_20260925_pricing_remove_branding.down,
    name: '20260925_pricing_remove_branding',
  },
  {
    up: migration_20260925_taxonomy_to_client_list.up,
    down: migration_20260925_taxonomy_to_client_list.down,
    name: '20260925_taxonomy_to_client_list',
  },
  {
    up: migration_20260925_trainer_location_country.up,
    down: migration_20260925_trainer_location_country.down,
    name: '20260925_trainer_location_country',
  },
  {
    up: migration_20260925_trainer_collaborating_brands.up,
    down: migration_20260925_trainer_collaborating_brands.down,
    name: '20260925_trainer_collaborating_brands',
  },
  {
    up: migration_20261013_remove_kleine_groepen.up,
    down: migration_20261013_remove_kleine_groepen.down,
    name: '20261013_remove_kleine_groepen',
  },
  {
    up: migration_20261013_duration_unit_modules.up,
    down: migration_20261013_duration_unit_modules.down,
    name: '20261013_duration_unit_modules',
  },
  {
    up: migration_20261013_pricing_remove_product_launch.up,
    down: migration_20261013_pricing_remove_product_launch.down,
    name: '20261013_pricing_remove_product_launch',
  },
  {
    up: migration_20261014_target_audience_three_levels.up,
    down: migration_20261014_target_audience_three_levels.down,
    name: '20261014_target_audience_three_levels',
  },
  {
    up: migration_20261014_practical_drop_online_praktijk.up,
    down: migration_20261014_practical_drop_online_praktijk.down,
    name: '20261014_practical_drop_online_praktijk',
  },
  {
    up: migration_20261014_level_into_target_audience.up,
    down: migration_20261014_level_into_target_audience.down,
    name: '20261014_level_into_target_audience',
  },
  {
    up: migration_20261014_course_location_country.up,
    down: migration_20261014_course_location_country.down,
    name: '20261014_course_location_country',
  },
  {
    up: migration_20261014_certifications.up,
    down: migration_20261014_certifications.down,
    name: '20261014_certifications',
  },
  {
    up: migration_20261014_collaborations.up,
    down: migration_20261014_collaborations.down,
    name: '20261014_collaborations',
  },
  {
    up: migration_20261014_trainer_cover_image.up,
    down: migration_20261014_trainer_cover_image.down,
    name: '20261014_trainer_cover_image',
  },
  {
    up: migration_20261014_type_drives_lesvorm.up,
    down: migration_20261014_type_drives_lesvorm.down,
    name: '20261014_type_drives_lesvorm',
  },
  {
    up: migration_20261014_copy_wellnessopleidingen.up,
    down: migration_20261014_copy_wellnessopleidingen.down,
    name: '20261014_copy_wellnessopleidingen',
  },
  {
    up: migration_20261029_unpin_homepage_courses.up,
    down: migration_20261029_unpin_homepage_courses.down,
    name: '20261029_unpin_homepage_courses',
  },
  {
    up: migration_20261029_unpublish_test_course.up,
    down: migration_20261029_unpublish_test_course.down,
    name: '20261029_unpublish_test_course',
  },
  {
    up: migration_20261029_brand_values.up,
    down: migration_20261029_brand_values.down,
    name: '20261029_brand_values',
  },
  {
    up: migration_20261029_legal_pages.up,
    down: migration_20261029_legal_pages.down,
    name: '20261029_legal_pages',
  },
  {
    up: migration_20261029_pricing_copy.up,
    down: migration_20261029_pricing_copy.down,
    name: '20261029_pricing_copy',
  },
  {
    up: migration_20261029_vacancies.up,
    down: migration_20261029_vacancies.down,
    name: '20261029_vacancies',
  },
  {
    up: migration_20261029_vacancies_apply.up,
    down: migration_20261029_vacancies_apply.down,
    name: '20261029_vacancies_apply',
  },
  {
    up: migration_20261029_demo_vacancies.up,
    down: migration_20261029_demo_vacancies.down,
    name: '20261029_demo_vacancies',
  },
  {
    up: migration_20261029_workspaces.up,
    down: migration_20261029_workspaces.down,
    name: '20261029_workspaces',
  },
  {
    up: migration_20261029_demo_workspaces.up,
    down: migration_20261029_demo_workspaces.down,
    name: '20261029_demo_workspaces',
  },
  {
    up: migration_20261029_homepage_copy.up,
    down: migration_20261029_homepage_copy.down,
    name: '20261029_homepage_copy',
  },
  {
    up: migration_20261104_invoices_billing.up,
    down: migration_20261104_invoices_billing.down,
    name: '20261104_invoices_billing',
  },
  {
    up: migration_20261113_round4_options.up,
    down: migration_20261113_round4_options.down,
    name: '20261113_round4_options',
  },
  {
    up: migration_20261116_vacancy_comp_basis.up,
    down: migration_20261116_vacancy_comp_basis.down,
    name: '20261116_vacancy_comp_basis',
  },
  {
    up: migration_20261116_new_prices.up,
    down: migration_20261116_new_prices.down,
    name: '20261116_new_prices',
  },
  {
    up: migration_20261116_course_kinds.up,
    down: migration_20261116_course_kinds.down,
    name: '20261116_course_kinds',
  },
  {
    up: migration_20261117_homepage_products.up,
    down: migration_20261117_homepage_products.down,
    name: '20261117_homepage_products',
  },
  {
    up: migration_20261117_branding_course_banner.up,
    down: migration_20261117_branding_course_banner.down,
    name: '20261117_branding_course_banner',
  },
  {
    up: migration_20261123_discount_codes.up,
    down: migration_20261123_discount_codes.down,
    name: '20261123_discount_codes',
  },
  {
    up: migration_20261203_leads_registrations_events.up,
    down: migration_20261203_leads_registrations_events.down,
    name: '20261203_leads_registrations_events',
  },
  {
    up: migration_20261204_workspace_rent_vat.up,
    down: migration_20261204_workspace_rent_vat.down,
    name: '20261204_workspace_rent_vat',
  },
  {
    up: migration_20261215_brand_reviews.up,
    down: migration_20261215_brand_reviews.down,
    name: '20261215_brand_reviews',
  },
  {
    up: migration_20261222_weekly_report.up,
    down: migration_20261222_weekly_report.down,
    name: '20261222_weekly_report',
  },
];
