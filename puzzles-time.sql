-- 4 דקות לכל חידה (240 שניות)
update escape_puzzles set seconds = 240
where theme_id = (select id from escape_themes where name = 'תעלומת פך השמן');

-- חידה 1: תוספת 30 שניות עבור אנימציית הפתיחה
update escape_puzzles set seconds = 270
where step = 1 and theme_id = (select id from escape_themes where name = 'תעלומת פך השמן');
