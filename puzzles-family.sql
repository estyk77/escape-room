-- חידה 4: סרטון. להחליף את שם הקובץ, האפשרויות והמספר בתשובה
update escape_puzzles set
 question = E'[וידאו:event.mp4;אפשרות 1,אפשרות 2,אפשרות 3,אפשרות 4,אפשרות 5] צפו בקטע ובחרו באיזה אירוע משפחתי זה היה.',
 answer = '3',
 hint1 = 'שימו לב למה שיושב על השולחן ולמי שנמצא ברקע.',
 hint2 = 'זה לא חתונה.'
where step = 4 and theme_id = (select id from escape_themes where name = 'תעלומת פך השמן');

-- חידה 6: התאמת תמונות לשנים. התשובה היא המספר הסידורי של השנה (ברשימה) לכל תמונה לפי סדר התמונות
update escape_puzzles set
 question = E'[התאמה:a1.jpg,a2.jpg,a3.jpg,a4.jpg,a5.jpg;תשס״ג,תשס״ט,תשע״א,תשע״ה,תשפ״ב] שייכו לכל תמונה את השנה העברית שבה צולמה.',
 answer = '31245',
 hint1 = 'התחילו מהתמונה שאתם בטוחים בשנתה והשלימו משם.',
 hint2 = 'שימו לב מי נמצא בתמונה ומה גילו.'
where step = 6 and theme_id = (select id from escape_themes where name = 'תעלומת פך השמן');
