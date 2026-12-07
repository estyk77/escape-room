-- חידה חדשה (הווי משפחתי): בכמה דירות משפחת קצנלבוגן התגוררה. התשובה: 4
-- מוסיפה שלב לפני השער האחרון: החידה האחרונה זזה משלב 7 לשלב 8, והחדשה נכנסת כשלב 7. להריץ פעם אחת בלבד!
update escape_puzzles set step = 8
where step = 7 and theme_id = (select id from escape_themes where name = 'תעלומת פך השמן');

insert into escape_puzzles (theme_id, step, question, answer, hint1, hint2, clue, seconds)
select theme_id, 7,
 'בכמה דירות משפחת קצנלבוגן התגוררה?',
 '4',
 'חשבו על כל הכתובות שבהן המשפחה גרה לאורך השנים, ולא רק על הנוכחית.',
 'התשובה היא מספר בין 3 ל-5.',
 null,
 seconds
from escape_puzzles
where step = 6 and theme_id = (select id from escape_themes where name = 'תעלומת פך השמן');
