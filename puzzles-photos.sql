-- חידה 6: התאמת 6 תמונות לשנים
update escape_puzzles set
 question = E'[התאמה:p1.jpg,p2.jpg,p3.jpg,p4.jpg,p5.jpg,p6.jpg;תשע״ד,תשע״ה,תשע״ט,תש״פ,תשפ״ד,תשפ״ו;416352] שייכו לכל תמונה את השנה העברית שבה צולמה. שנה שלא מתאימה תסומן מיד כטעות.',
 answer = '416352'
where step = 6 and theme_id = (select id from escape_themes where name = 'תעלומת פך השמן');
