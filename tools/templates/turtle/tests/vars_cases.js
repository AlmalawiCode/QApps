// Every variable case, ONE BY ONE: the page against real Python (owner, 19 Dec 2026: «each case must be tested individually,
// and all must pass»). The cases are the 63 of proposals/2026-12-19_Variables_All_Cases_vs_Python_AR.html plus new ones
// (decimals typed in the box, tiny and huge numbers, the limits, texts in questions and in turtle blocks, Logo, links).
// For each case the page runs the program (compile()), makes its Python (pyProgram()), and Python runs that code with the stub
// turtle. PASS needs ALL of:
//   same    — the same printed lines, the same final value in every variable (Python's print()), the same distance walked
//   error   — when Python stops with an error, the page stops too, at the same place, and its message names that Python error
//   want    — the printed lines are exactly the ones written in the case (so page and Python cannot be wrong the same way)
//   steps   — «خطوة بخطوة» shows the reduction written in the case: (2 + 3) × 4 ← 5 × 4 ← 20
//   pageOnly— the few cases where the page stops on purpose and Python does not (a number too big to keep exactly, a text
//             longer than 200 letters): the page message must say why, kindly
// Then: links (old {a, op, b} lines load; broken lines are dropped), Logo text lines, and the language switch.
// Exit 1 if anything fails. Report: out/vars_cases.txt (one line per case).
const { URL0, OUT, launch } = require('./lib');
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const STUB = path.join(__dirname, 'stub'), PYD = OUT + 'vars_py/'; fs.mkdirSync(PYD, { recursive: true });

// [id, title, variables [[id, name, code]], program (page block makers), expectations]
const CASES = String.raw`[
 ["a1","قيمة أولى",[["v1","العمر","age"]],[ASG("v1",7),PRINT(VL("$v1"))],{want:["7"]}],
 ["a2","قيمة سالبة",[["v1","س","x"]],[ASG("v1",-5),PRINT(VL("$v1"))],{want:["-5"]}],
 ["a3","تغيير القيمة",[["v1","العمر","age"]],[ASG("v1",7),ASG("v1",10),PRINT(VL("$v1"))],{want:["10"]}],
 ["a4","نسخ متغيّر",[["v1","العمر","age"],["v2","عمري","myage"]],[ASG("v1",7),ASG("v2","$v1"),ASG("v1",20),PRINT(VL("$v1"),VL("$v2"))],{want:["20 7"]}],
 ["a5","حساب بأرقام فقط",[["v1","المجموع","total"]],[ASG("v1",5,"+",3),PRINT(VL("$v1"))],{want:["8"]}],
 ["a6","رقم بكسر مكتوب في الصندوق",[["v1","س","x"]],[ASG("v1",2.5),PRINT(VL("$v1"))],{want:["2.5"]}],
 ["a7","رقم بكسر × 2",[["v1","س","x"]],[ASG("v1",2.5,"*",2),PRINT(VL("$v1"))],{want:["5.0"]}],
 ["b1","زيادة",[["v1","العمر","age"]],[ASG("v1",7),ASG("v1","$v1","+",1),PRINT(VL("$v1"))],{want:["8"]}],
 ["b2","طرح",[["v1","الطول","size"]],[ASG("v1",100),ASG("v1","$v1","-",5),PRINT(VL("$v1"))],{want:["95"]}],
 ["b3","ضرب",[["v1","الطول","size"]],[ASG("v1",6),ASG("v1","$v1","*",2),PRINT(VL("$v1"))],{want:["12"]}],
 ["b4","قسمة نتيجتها عدد صحيح",[["v1","الزاوية","angle"]],[ASG("v1",360,"/",4),PRINT(VL("$v1"))],{want:["90.0"]}],
 ["b5","قسمة نتيجتها كسر",[["v1","الزاوية","angle"]],[ASG("v1",360,"/",7),PRINT(VL("$v1"))],{want:["51.42857142857143"]}],
 ["b6","متغيّران معًا",[["v1","أ","a"],["v2","ب","b"],["v3","المجموع","total"]],[ASG("v1",4),ASG("v2",6),ASG("v3","$v1","+","$v2"),PRINT(VL("$v3"))],{want:["10"]}],
 ["b7","نتيجة سالبة",[["v1","س","x"]],[ASG("v1",3,"-",10),PRINT(VL("$v1"))],{want:["-7"]}],
 ["b8","رقم كبير (عشرة ملايين)",[["v1","س","x"]],[ASG("v1",1000),R(4,ASG("v1","$v1","*",10)),PRINT(VL("$v1"))],{want:["10000000"]}],
 ["b9","كسر ثم ضرب",[["v1","س","x"]],[ASG("v1",1,"/",3),ASG("v1","$v1","*",3),PRINT(VL("$v1"))],{want:["1.0"]}],
 ["b10","0.1 + 0.2 كما في Python",[["v1","س","x"]],[ASG("v1",0.1,"+",0.2),PRINT(VL("$v1"))],{want:["0.30000000000000004"]}],
 ["b11","رقم صغير جدًا",[["v1","س","x"]],[ASG("v1",1,"/",100000),PRINT(VL("$v1"))],{want:["1e-05"]}],
 ["b12","قسمة سالبة",[["v1","س","x"]],[ASG("v1",-7,"/",2),PRINT(VL("$v1"))],{want:["-3.5"]}],
 ["b13","صفر بكسر",[["v1","س","x"]],[ASG("v1",0,"/",5),PRINT(VL("$v1"))],{want:["0.0"]}],
 ["b14","عدد صحيح × كسر",[["v1","س","x"]],[ASG("v1",4),ASG("v1","$v1","*",0.5),PRINT(VL("$v1"))],{want:["2.0"]}],
 ["b15","رقم كبير حتى الحد",[["v1","س","x"]],[ASG("v1",1000000000000000),PRINT(VL("$v1"))],{want:["1000000000000000"]}],
 ["b16","أكبر من الحد: تتوقف الصفحة بلطف",[["v1","س","x"]],[ASG("v1",1000000000000000),ASG("v1","$v1","*",10),PRINT(VL("$v1"))],{pageOnly:"أكبر مما تستطيع الصفحة"}],
 ["c1","في «تقدّم»",[["v1","الطول","size"]],[ASG("v1",80),FD("$v1")],{}],
 ["c2","في «استدر»",[["v1","الزاوية","angle"]],[ASG("v1",45),FD(100),TURN("$v1"),FD(100)],{}],
 ["c3","في عدد مرات «كرّر»",[["v1","العدد","count"],["v2","س","x"]],[ASG("v1",5),ASG("v2",0),R("$v1",ASG("v2","$v2","+",1)),PRINT(VL("$v2"))],{want:["5"]}],
 ["c4","عدد مرات «كرّر» من قسمة",[["v1","العدد","count"],["v2","س","x"]],[ASG("v1",7,"/",2),ASG("v2",0),R("$v1",ASG("v2","$v2","+",1)),PRINT(VL("$v2"))],{want:["3"]}],
 ["c5","في حجم الشكل",[["v1","الطول","size"]],[ASG("v1",60),S("sq","$v1")],{}],
 ["c6","في سُمك القلم",[["v1","السماكة","width"]],[ASG("v1",4),PEN("down","$v1"),FD(50)],{}],
 ["c7","يتغيّر داخل «كرّر» ويبقى بعده",[["v1","الطول","size"]],[ASG("v1",0),R(10,ASG("v1","$v1","+",5)),PRINT(VL("$v1"))],{want:["50"]}],
 ["c8","«تقدّم» بكسر",[["v1","الطول","size"]],[ASG("v1",100,"/",3),FD("$v1")],{}],
 ["c9","«استدر» أكثر من دورة",[["v1","الزاوية","angle"]],[ASG("v1",450),FD(100),TURN("$v1"),FD(100)],{}],
 ["d1","«إذا» أصغر من",[["v1","العمر","age"]],[ASG("v1",9),IFX(Q("lt",12,"$v1"),[PRINT(TX("طفل"))],[],[PRINT(TX("كبير"))])],{want:["طفل"]}],
 ["d2","«إذا» يساوي",[["v1","العمر","age"]],[ASG("v1",12),IFX(Q("eq",12,"$v1"),[PRINT(TX("نعم"))],[],[PRINT(TX("لا"))])],{want:["نعم"]}],
 ["d3","«إذا» زوجي",[["v1","العدد","count"]],[ASG("v1",8),IFX(Q("even",2,"$v1"),[PRINT(TX("زوجي"))],[],[PRINT(TX("فردي"))])],{want:["زوجي"]}],
 ["d4","«إذا» من مضاعفات",[["v1","العدد","count"]],[ASG("v1",15),IFX(Q("mult",5,"$v1"),[PRINT(TX("نعم"))],[],[PRINT(TX("لا"))])],{want:["نعم"]}],
 ["d5","«إذا» على كسر",[["v1","س","x"]],[ASG("v1",7,"/",2),IFX(Q("gt",3,"$v1"),[PRINT(TX("أكبر"))],[],[PRINT(TX("ليس أكبر"))])],{want:["أكبر"]}],
 ["d6","متغيّر يأخذ قيمة داخل «إذا»",[["v1","العمر","age"],["v2","الطول","size"]],[ASG("v1",5),IFX(Q("lt",12,"$v1"),[ASG("v2",50)],[],[ASG("v2",100)]),PRINT(VL("$v2"))],{want:["50"]}],
 ["d7","90.0 يساوي 90",[["v1","الزاوية","angle"]],[ASG("v1",360,"/",4),IFX(Q("eq",90,"$v1"),[PRINT(TX("نعم"))],[],[PRINT(TX("لا"))])],{want:["نعم"]}],
 ["e1","«كرّر طالما» بمتغيّر",[["v1","الطول","size"]],[ASG("v1",0),WHILE(Q("lt",200,"$v1"),ASG("v1","$v1","+",30)),PRINT(VL("$v1"))],{want:["210"]}],
 ["e2","«نفّذ ثم كرّر طالما»",[["v1","الطول","size"]],[ASG("v1",300),DOWHILE(Q("lt",200,"$v1"),ASG("v1","$v1","+",30)),PRINT(VL("$v1"))],{want:["330"]}],
 ["f1","اطبع نصًّا ومتغيّرًا",[["v1","العمر","age"]],[ASG("v1",9),PRINT(TX("عمري"),VL("$v1"),TX("سنوات"))],{want:["عمري 9 سنوات"]}],
 ["f2","كلمة العمر والمتغيّر العمر",[["v1","العمر","age"]],[ASG("v1",9),PRINT(TX("العمر")),PRINT(VL("$v1"))],{want:["العمر","9"]}],
 ["f3","اطبع كسرًا",[["v1","س","x"]],[ASG("v1",10,"/",4),PRINT(VL("$v1"))],{want:["2.5"]}],
 ["f4","اكتب المتغيّر على الورقة",[["v1","الزاوية","angle"]],[ASG("v1",360,"/",7),WRITE(VL("$v1"),18,"flat")],{written:"51.42857142857143"}],
 // «%» باقي القسمة and «⛔ اكسر الحلقة» (20 Dec 2026): each checked against real Python
 ["m1","باقي القسمة 13 % 12",[["v1","س","x"]],[ASG("v1",13,"%",12),PRINT(VL("$v1"))],{want:["1"]}],
 ["m2","باقي سالب -1 % 12",[["v1","س","x"]],[ASG("v1",-1,"%",12),PRINT(VL("$v1"))],{want:["11"]}],
 ["m3","قاسم سالب 7 % -3",[["v1","س","x"]],[ASG("v1",7,"%",-3),PRINT(VL("$v1"))],{want:["-2"]}],
 ["m4","كسر 7.5 % 2",[["v1","س","x"]],[ASG("v1",7.5,"%",2),PRINT(VL("$v1"))],{want:["1.5"]}],
 ["m5","عدد صحيح % كسر 6 % 2.5",[["v1","س","x"]],[ASG("v1",6,"%",2.5),PRINT(VL("$v1"))],{want:["1.0"]}],
 ["m6","% مثل × في الترتيب 2 + 7 % 4 * 3",[["v1","س","x"]],[ASGX("v1",2,"+",7,"%",4,"*",3),PRINT(VL("$v1"))],{want:["11"]}],
 ["m7","× ثم % من اليسار 3 * 5 % 4",[["v1","س","x"]],[ASGX("v1",3,"*",5,"%",4),PRINT(VL("$v1"))],{want:["3"]}],
 ["m8","باقي القسمة على صفر",[["v1","س","x"],["v2","ص","y"]],[ASG("v2",0),ASG("v1",10,"%","$v2"),PRINT(VL("$v1"))],{err:"ZeroDivisionError"}],
 ["m9","نص % رقم",[["v1","س","x"]],[ASG("v1",TX("سارة")),ASG("v1","$v1","%",2),PRINT(VL("$v1"))],{err:"TypeError"}],
 ["k1","اكسر داخل «كرّر 10»",[["v1","س","x"]],[ASG("v1",0),R(10,ASG("v1","$v1","+",1),IFX(Q("eq",4,"$v1"),[BRK()])),PRINT(VL("$v1"))],{want:["4"]}],
 ["k2","اكسر «كرّر دائمًا»",[["v1","س","x"]],[ASG("v1",1),FOREVER(ASG("v1","$v1","*",2),IFX(Q("gt",100,"$v1"),[BRK()])),PRINT(VL("$v1"))],{want:["128"]}],
 ["k3","اكسر الحلقة الداخلية فقط",[["v1","س","x"]],[ASG("v1",0),R(3,R(5,ASG("v1","$v1","+",1),IFX(Q("mult",2,"$v1"),[BRK()]))),PRINT(VL("$v1"))],{want:["6"]}],
 ["k4","اكسر «كرّر طالما»",[["v1","س","x"]],[ASG("v1",0),WHILE(Q("lt",100,"$v1"),ASG("v1","$v1","+",7),IFX(Q("mult",5,"$v1"),[BRK()])),PRINT(VL("$v1"))],{want:["35"]}],
 ["k5","اكسر «نفّذ ثم كرّر طالما»",[["v1","س","x"]],[ASG("v1",0),DOWHILE(Q("lt",100,"$v1"),ASG("v1","$v1","+",3),IFX(Q("gt",10,"$v1"),[BRK()])),PRINT(VL("$v1"))],{want:["12"]}],
 ["k6","يطبع بعد الحلقة",[["v1","س","x"]],[ASG("v1",0),R(3,ASG("v1","$v1","+",1),PRINT(TX("داخل")),BRK()),PRINT(TX("بعد")),PRINT(VL("$v1"))],{want:["داخل","بعد","1"]}],
 ["g1","متغيّر قبل أن يأخذ قيمة",[["v1","العمر","age"]],[PRINT(VL("$v1"))],{err:"NameError"}],
 ["g2","قسمة على صفر (متغيّر)",[["v1","س","x"],["v2","ص","y"]],[ASG("v2",0),ASG("v1",10,"/","$v2"),PRINT(VL("$v1"))],{err:"ZeroDivisionError"}],
 ["g3","قسمة على صفر برقم",[["v1","س","x"]],[ASG("v1",10,"/",0),PRINT(VL("$v1"))],{err:"ZeroDivisionError"}],
 ["g4","يطبع ثم يتوقف عند الخطأ",[["v1","س","x"]],[PRINT(TX("قبل")),ASG("v1",1,"/",0),PRINT(TX("بعد"))],{err:"ZeroDivisionError",want:["قبل"]}],
 ["t1","نص في المتغيّر",[["v1","الاسم","name"]],[ASG("v1",TX("سارة")),PRINT(VL("$v1"))],{want:["سارة"]}],
 ["t2","نص ومتغيّر نص في «اطبع»",[["v1","الاسم","name"]],[ASG("v1",TX("سارة")),PRINT(TX("مرحبًا"),VL("$v1"))],{want:["مرحبًا سارة"]}],
 ["t3","الرقم داخل «» نص",[["v1","س","x"]],[ASG("v1",TX("5")),PRINT(VL("$v1"))],{want:["5"]}],
 ["t4","رقم ثم نص",[["v1","س","x"]],[ASG("v1",5),ASG("v1",TX("خمسة")),PRINT(VL("$v1"))],{want:["خمسة"]}],
 ["t5","نص + نص",[["v1","أ","a"],["v2","ب","b"],["v3","الاسم","name"]],[ASG("v1",TX("سا")),ASG("v2",TX("رة")),ASG("v3","$v1","+","$v2"),PRINT(VL("$v3"))],{want:["سارة"]}],
 ["t6","نص + نص بمسافة",[["v1","الأول","first"],["v2","الأخير","last"],["v3","الكامل","full"]],[ASG("v1",TX("سارة")),ASG("v2",TX("أحمد")),ASGX("v3","$v1","+",TX(" "),"+","$v2"),PRINT(VL("$v3"))],{want:["سارة أحمد"]}],
 ["t7","نص × رقم",[["v1","الضحكة","laugh"]],[ASG("v1",TX("ها")),ASG("v1","$v1","*",3),PRINT(VL("$v1"))],{want:["هاهاها"]}],
 ["t7b","رقم × نص",[["v1","الضحكة","laugh"]],[ASGX("v1",3,"*",TX("ها")),PRINT(VL("$v1"))],{want:["هاهاها"]}],
 ["t7c","نص × 0 = نص فارغ",[["v1","س","x"]],[ASG("v1",TX("ها"),"*",0),PRINT(TX("["),VL("$v1"),TX("]"))],{want:["[  ]"]}],
 ["t8","نص + رقم",[["v1","الاسم","name"],["v2","س","x"]],[ASG("v1",TX("سارة")),ASG("v2","$v1","+",1),PRINT(VL("$v2"))],{err:"TypeError",msg:"لا أستطيع أن أجمع نصًّا"}],
 ["t9","«5» نصًّا + 1",[["v1","س","x"]],[ASG("v1",TX("5")),ASG("v1","$v1","+",1),PRINT(VL("$v1"))],{err:"TypeError",msg:"احذف العلامتين"}],
 ["t10","نص − رقم",[["v1","الاسم","name"],["v2","س","x"]],[ASG("v1",TX("سارة")),ASG("v2","$v1","-",1)],{err:"TypeError",msg:"الطرح للأرقام فقط"}],
 ["t11","نص ÷ رقم",[["v1","الاسم","name"],["v2","س","x"]],[ASG("v1",TX("سارة")),ASG("v2","$v1","/",2)],{err:"TypeError",msg:"القسمة للأرقام فقط"}],
 ["t12","نص × نص",[["v1","أ","a"],["v2","س","x"]],[ASG("v1",TX("سا")),ASG("v2","$v1","*","$v1")],{err:"TypeError",msg:"لا نضرب نصًّا في نص"}],
 ["t12b","نص × كسر",[["v1","س","x"]],[ASG("v1",TX("ها"),"*",2.5)],{err:"TypeError",msg:"عددًا صحيحًا"}],
 ["t13","«إذا» النص يساوي",[["v1","الاسم","name"]],[ASG("v1",TX("سارة")),IFX(Q("eq",TX("سارة"),"$v1"),[PRINT(TX("أهلًا سارة"))],[],[PRINT(TX("من أنت؟"))])],{want:["أهلًا سارة"]}],
 ["t13b","نص يساوي رقمًا: لا",[["v1","س","x"]],[ASG("v1",TX("5")),IFX(Q("eq",5,"$v1"),[PRINT(TX("نعم"))],[],[PRINT(TX("لا"))])],{want:["لا"]}],
 ["t13c","نص أصغر من نص",[["v1","الاسم","name"]],[ASG("v1",TX("أحمد")),IFX(Q("lt",TX("سارة"),"$v1"),[PRINT(TX("قبلها"))],[],[PRINT(TX("بعدها"))])],{want:["قبلها"]}],
 ["t14","«إذا» النص زوجي",[["v1","الاسم","name"]],[ASG("v1",TX("سارة")),IFX(Q("even",2,"$v1"),[PRINT(TX("زوجي"))])],{err:"TypeError",msg:"للأرقام فقط"}],
 ["t15","«إذا» النص أصغر من رقم",[["v1","الاسم","name"]],[ASG("v1",TX("سارة")),IFX(Q("lt",12,"$v1"),[PRINT(TX("نعم"))])],{err:"TypeError",msg:"أقارن نصًّا برقم"}],
 ["t16","نص في عدد مرات «كرّر»",[["v1","العدد","n"]],[ASG("v1",TX("3")),R("$v1",PRINT(TX("مرحبًا")))],{err:"TypeError",msg:"يحتاج رقمًا"}],
 ["t17","نص في «تقدّم»",[["v1","الاسم","name"]],[ASG("v1",TX("سارة")),FD("$v1")],{err:"TypeError",msg:"يحتاج رقمًا"}],
 ["t18","نص أطول من 200 حرف",[["v1","س","x"]],[ASG("v1",TX("هاها")),R(7,ASG("v1","$v1","+","$v1")),PRINT(TX("لن يظهر"))],{pageOnly:"أطول من 200"}],
 ["t19","النص يُكتب على الورقة",[["v1","الاسم","name"]],[ASG("v1",TX("سارة")),WRITE(VL("$v1"),18,"flat")],{written:"سارة"}],
 ["t20","«من مضاعفات» على نص",[["v1","الاسم","name"]],[ASG("v1",TX("سارة")),IFX(Q("mult",3,"$v1"),[PRINT(TX("نعم"))])],{err:"TypeError",msg:"للأرقام فقط"}],
 ["L1","English text + text",[["v1","a","a"],["v2","b","b"]],[ASG("v1",TX("Hello")),ASGX("v2","$v1","+",TX(" "),"+",TX("World")),PRINT(VL("$v2"))],{want:["Hello World"]}],
 ["L2","نص صيني × 2",[["v1","س","x"]],[ASG("v1",TX("你好"),"*",2),PRINT(VL("$v1"))],{want:["你好你好"]}],
 ["L3","emoji × 3",[["v1","س","x"]],[ASGX("v1",TX("🐢"),"*",3),PRINT(VL("$v1"))],{want:["🐢🐢🐢"]}],
 ["L4","نص هندي يساوي",[["v1","س","x"]],[ASG("v1",TX("नमस्ते")),IFX(Q("eq",TX("नमस्ते"),"$v1"),[PRINT(TX("yes"))],[],[PRINT(TX("no"))])],{want:["yes"]}],
 ["L5","«٥» بأرقام عربية نصًّا + 1",[["v1","س","x"]],[ASG("v1",TX("٥")),ASG("v1","$v1","+",1)],{err:"TypeError",msg:"احذف العلامتين"}],
 ["L6","«五» صينية ليست رقمًا + 1",[["v1","س","x"]],[ASG("v1",TX("五")),ASG("v1","$v1","+",1)],{err:"TypeError",msg:"لا أستطيع أن أجمع"}],
 ["L7","نص روسي + نص",[["v1","س","x"]],[ASGX("v1",TX("При"),"+",TX("вет")),PRINT(VL("$v1"))],{want:["Привет"]}],
 ["L8","200 حرف بالضبط مسموح (emoji)",[["v1","س","x"]],[ASGX("v1",TX("🐢🐢🐢🐢🐢🐢🐢🐢🐢🐢"),"*",20),PRINT(TX("ok"))],{want:["ok"]}],
 ["p1","الضرب قبل الجمع",[["v1","س","x"]],[ASGX("v1",2,"+",3,"*",4),PRINT(VL("$v1"))],{want:["14"],steps:["2 + 3 × 4","2 + 12","14"]}],
 ["p2","الأقواس أولًا",[["v1","س","x"]],[ASGX("v1",PAR(2,"+",3),"*",4),PRINT(VL("$v1"))],{want:["20"],steps:["(2 + 3) × 4","5 × 4","20"]}],
 ["p3","من اليسار إلى اليمين",[["v1","س","x"]],[ASGX("v1",10,"-",4,"-",3),PRINT(VL("$v1"))],{want:["3"],steps:["10 − 4 − 3","6 − 3","3"]}],
 ["p4","قسمتان",[["v1","س","x"]],[ASGX("v1",100,"/",10,"/",2),PRINT(VL("$v1"))],{want:["5.0"],steps:["100 ÷ 10 ÷ 2","10.0 ÷ 2","5.0"]}],
 ["p5","المتوسّط بالأقواس",[["v1","أ","a"],["v2","ب","b"],["v3","المتوسط","avg"]],[ASG("v1",4),ASG("v2",7),ASGX("v3",PAR("$v1","+","$v2"),"/",2),PRINT(VL("$v3"))],{want:["5.5"],steps:["(4 + 7) ÷ 2","11 ÷ 2","5.5"]}],
 ["p6","بلا أقواس: نتيجة أخرى",[["v1","أ","a"],["v2","ب","b"],["v3","المتوسط","avg"]],[ASG("v1",4),ASG("v2",7),ASGX("v3","$v1","+","$v2","/",2),PRINT(VL("$v3"))],{want:["7.5"],steps:["4 + 7 ÷ 2","4 + 3.5","7.5"]}],
 ["p7","أقواس داخل أقواس",[["v1","س","x"]],[ASGX("v1",PAR(PAR(2,"+",3),"*",PAR(4,"-",1)),"*",2),PRINT(VL("$v1"))],{want:["30"],steps:["((2 + 3) × (4 − 1)) × 2","(5 × (4 − 1)) × 2","(5 × 3) × 2","15 × 2","30"]}],
 ["p8","الزاوية من عدد الأضلاع",[["v1","الأضلاع","sides"],["v2","الزاوية","angle"]],[ASG("v1",5),ASG("v2",360,"/","$v1"),PRINT(VL("$v2"))],{want:["72.0"],steps:["360 ÷ 5","72.0"]}],
 ["p10","نص في أقواس × رقم",[["v1","الاسم","name"],["v2","س","x"]],[ASG("v1",TX("سارة")),ASGX("v2",PAR("$v1","+",TX("!")),"*",2),PRINT(VL("$v2"))],{want:["سارة!سارة!"],steps:["(«سارة» + «!») × 2","«سارة!» × 2","«سارة!سارة!»"]}],
 ["p11","ستة أرقام في سطر",[["v1","س","x"]],[ASGX("v1",1,"+",2,"*",3,"-",4,"/",2,"+",PAR(5,"*",6)),PRINT(VL("$v1"))],{want:["35.0"]}],
 ["p12","المتغيّر نفسه في الجهتين مع أقواس",[["v1","العمر","age"]],[ASG("v1",7),ASGX("v1",PAR("$v1","+",3),"*",4),PRINT(VL("$v1"))],{want:["40"],steps:["(7 + 3) × 4","10 × 4","40"]}]
]`;

function runPy(name, code) {
  const f = PYD + name + '.py'; fs.writeFileSync(f, code);
  const dump = PYD + name + '.json'; try { fs.unlinkSync(dump); } catch (e) {}
  const r = spawnSync('python3', [path.join(STUB, 'run_one.py'), STUB, f], { encoding: 'utf8', timeout: 30000, env: Object.assign({}, process.env, { STUB_DUMP: dump }) });
  const lines = (r.stdout || '').split('\n'); if (lines[lines.length - 1] === '') lines.pop();
  const errLine = (r.stderr || '').trim().split('\n').pop() || '';
  return { out: lines.filter(l => !l.startsWith('STUB_OK') && !l.startsWith('@@')), probes: lines.filter(l => l.startsWith('@@')),
    err: /^[A-Za-z]+Error\b/.test(errLine) ? errLine : '', ok: lines.some(l => l.startsWith('STUB_OK')),
    written: fs.existsSync(dump) ? JSON.parse(fs.readFileSync(dump, 'utf8')).map(t => t[3]) : [] };
}

(async () => {
  const R = [], ok = (name, cond, info = '') => { R.push((cond ? 'PASS ' : 'FAIL ') + name + (info && !cond ? ' — ' + String(info).slice(0, 400) : '')); return cond; };
  const browser = await launch(), page = await browser.newPage(); const errs = [];
  await page.setViewport({ width: 1400, height: 1000 });   // the computer layout: the program is on screen, so the boxes can be typed in
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL0 + '?lang=ar', { waitUntil: 'networkidle0' });
  const res = await page.evaluate(src => eval(src).map(([id, title, vs, p, want]) => {
    const V = vs.map(([i, n, c]) => ({ id: i, name: n, code: c }));
    vars = V; prog = JSON.parse(JSON.stringify(p));
    const trace = [], r = compile(prog, trace, 1, V);
    renderCode(); const py = pyProgram(); codeKind = 'logo'; renderCode(); const logo = $('code').textContent; codeKind = 'py';
    const segs = r.segs.filter(s => !s[11]), dist = segs.length ? Math.hypot(segs[segs.length - 1][2] - segs[0][0], segs[segs.length - 1][3] - segs[0][1]) : 0;
    const asg = trace.filter(e => e.kind === 'asg');
    return { id, title, want, vars: V, py, logo, err: r.err || '', out: r.out ? r.out.lines.map(l => l.s) : [], dist,
      env: V.map(v => v.id in r.env ? nf(r.env[v.id]) : '؟'), written: r.segs.filter(s => s[11]).map(s => String(s[11].s)),
      steps: asg.length ? asg[asg.length - 1].steps : null, stepLine: asg.length ? stepText(asg[asg.length - 1], r.env) : '' };
  }), CASES);
  for (const c of res) {
    const w = c.want, tag = `${c.id} ${c.title}`;
    // Python: the same program, then each variable's value and the distance from the start (before turtle.done())
    const probe = 'import math\n' + c.vars.map(v => `try:\n    print("@@", ${v.code})\nexcept NameError:\n    print("@@", "؟")`).join('\n') +
      '\nprint("@@POS", round(math.hypot(t.x, t.y), 6))\n';
    const p = runPy(c.id, c.py.replace(/\nturtle\.done\(\)\s*$/, '\n' + probe + 'turtle.done()'));
    const pyEnv = p.probes.filter(l => l.startsWith('@@ ')).map(l => l.slice(3)), pyPos = +((p.probes.find(l => l.startsWith('@@POS')) || ' 0').split(' ')[1]);
    const fails = [];
    if (w.pageOnly) {
      if (!c.err.includes(w.pageOnly)) fails.push(`the page should stop with «${w.pageOnly}…», got «${c.err}»`);
    } else if (w.err) {
      if (!p.err.startsWith(w.err)) fails.push(`Python should stop with ${w.err}, got «${p.err || 'no error'}»`);
      if (!c.err) fails.push('the page did not stop');
      else if (!c.err.includes(w.err)) fails.push(`the page message does not name ${w.err}: «${c.err}»`);
      if (w.msg && !c.err.includes(w.msg)) fails.push(`the page message lacks «${w.msg}»: «${c.err}»`);
      if (JSON.stringify(c.out) !== JSON.stringify(p.out)) fails.push(`printed before the stop: page ${JSON.stringify(c.out)} Python ${JSON.stringify(p.out)}`);
    } else {
      if (c.err) fails.push(`the page stopped: «${c.err}»`);
      if (p.err || !p.ok) fails.push(`Python stopped: «${p.err}»`);
      if (JSON.stringify(c.out) !== JSON.stringify(p.out)) fails.push(`printed: page ${JSON.stringify(c.out)} Python ${JSON.stringify(p.out)}`);
      if (JSON.stringify(c.env) !== JSON.stringify(pyEnv)) fails.push(`values: page ${JSON.stringify(c.env)} Python ${JSON.stringify(pyEnv)}`);
      if (Math.abs(c.dist - pyPos) > 1e-6) fails.push(`distance walked: page ${c.dist} Python ${pyPos}`);
    }
    if (w.want && JSON.stringify(c.out) !== JSON.stringify(w.want)) fails.push(`expected the lines ${JSON.stringify(w.want)}, page printed ${JSON.stringify(c.out)}`);
    if (w.steps && JSON.stringify(c.steps) !== JSON.stringify(w.steps)) fails.push(`steps: expected ${JSON.stringify(w.steps)}, page ${JSON.stringify(c.steps)}`);
    if (w.steps && !w.steps.every(s => c.stepLine.includes(s))) fails.push(`the step line does not show every step: «${c.stepLine}»`);
    if (w.written && !(c.written.includes(w.written) && p.written.includes(w.written))) fails.push(`written: page ${JSON.stringify(c.written)} Python ${JSON.stringify(p.written)}`);
    ok(tag, !fails.length, fails.join(' | '));
  }
  // EVERY «=» line of EVERY case typed in the box, as a child does it (owner chose the typed box, 19 Dec 2026): the box is emptied,
  // the line is typed key by key, and each variable is CHOSEN from the list that a typed letter opens (it is never typed).
  // PASS: the box reads back exactly the line of the case, no red message, and the program prints and keeps the same values.
  let typedLines = 0;
  for (let ci = 0; ci < res.length; ci++) {
    const info = await page.evaluate((src, ci) => {
      const [id, , vs, p] = eval(src)[ci]; vars = vs.map(([i, n, c]) => ({ id: i, name: n, code: c })); prog = JSON.parse(JSON.stringify(p)); render();
      return { id, boxes: [...document.querySelectorAll('#prog .blk.asg')].map(el => { const b = blockAt(el.dataset.path); return { path: el.dataset.path, src: srcOf(b), x: JSON.stringify(b.x) }; }) };
    }, CASES, ci);
    const fails = [];
    for (const bx of info.boxes) {
      const sel = `#prog .blk.asg[data-path="${bx.path}"] .xbox`;
      await page.focus(sel); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
      for (const t of bx.src) {
        if (typeof t === 'string') { await page.keyboard.type(t); continue; }
        await page.keyboard.type('ب');                                   // a letter: not typed, the list opens
        const open = await page.evaluate(() => { const m = document.getElementById('xvmenu'); return !!m && !m.hidden; });
        if (!open) { fails.push('a letter did not open the list'); break; }
        await page.click(`#xvmenu button[data-mv="${t.v}"]`);
      }
      await page.$eval(sel, e => e.blur());
      const got = await page.evaluate((p, sel) => { const b = blockAt(p); return { x: JSON.stringify(b.x), bad: b.bad ? b.bad.err[0] : '', red: document.querySelector(sel).classList.contains('bad'), letters: /[a-zA-Z]|ب/.test([...document.querySelector(sel).childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join('').replace(/«[^»]*»|"[^"]*"/g, '')) }; }, bx.path, sel);
      typedLines++;
      if (got.x !== bx.x) fails.push(`typed «${bx.src.map(t => typeof t === 'string' ? t : '[' + t.v + ']').join('')}» read as ${got.x}, the case has ${bx.x}`);
      if (got.bad || got.red) fails.push(`red message: ${got.bad}`);
      if (got.letters) fails.push('a letter was written in the box');
    }
    const after = await page.evaluate(() => { const r = compile(prog, null, 1, vars); return { err: r.err || '', out: r.out ? r.out.lines.map(l => l.s) : [], env: vars.map(v => v.id in r.env ? nf(r.env[v.id]) : '؟') }; });
    const c = res[ci];
    if (JSON.stringify(after.out) !== JSON.stringify(c.out) || JSON.stringify(after.env) !== JSON.stringify(c.env) || after.err !== c.err) fails.push(`after typing: printed ${JSON.stringify(after.out)} values ${JSON.stringify(after.env)}; before ${JSON.stringify(c.out)} ${JSON.stringify(c.env)}`);
    ok(`typed ${info.id}: ${info.boxes.length} «=» line(s) typed in the box, same program and result`, !fails.length, fails.join(' | '));
  }
  ok(`typed: ${typedLines} «=» lines typed key by key in all`, typedLines > 100, typedLines);

  // the new examples (71–75: a text, a text × 3, brackets, an average, a text question), AR and EN: page and Python print the same
  for (const lang of ['ar', 'en']) {
    await page.goto(URL0 + '?lang=' + lang, { waitUntil: 'networkidle0' });
    const exs = await page.evaluate(() => [71, 72, 73, 74, 75].map(i => {
      const x = EXAMPLES[i]; vars = exVars(x); prog = exProg(x);
      const r = compile(prog, null, 1, vars); renderCode();
      return { i, err: r.err || '', out: r.out ? r.out.lines.map(l => l.s) : [], py: pyProgram() };
    }));
    for (const e of exs) { const p = runPy(`ex${e.i}_${lang}`, e.py);
      ok(`example ${e.i} (${lang}): page and Python print the same, no error`, !e.err && p.ok && !p.err && e.out.length > 0 && JSON.stringify(e.out) === JSON.stringify(p.out), `page ${JSON.stringify(e.out)} Python ${JSON.stringify(p.out)} ${p.err}`); }
  }
  await page.goto(URL0 + '?lang=ar', { waitUntil: 'networkidle0' });
  // Logo of a text line: WORD joins texts, REPEAT.WORD repeats one (a helper Logo needs; defined once at the top)
  const lg = id => res.find(c => c.id === id).logo;
  ok('logo: text + text uses WORD', /MAKE "full \(WORD :first "\|? ?\|? :last\)|MAKE "full \(WORD :first "\| \| :last\)/.test(lg('t6')), lg('t6'));
  ok('logo: text × 3 uses REPEAT.WORD, defined once', /MAKE "laugh \(REPEAT\.WORD :laugh 3\)/.test(lg('t7')) && (lg('t7').match(/TO REPEAT\.WORD/g) || []).length === 1, lg('t7'));
  ok('logo: brackets kept', /MAKE "x \(2 \+ 3\) \* 4/.test(lg('p2')), lg('p2'));
  ok('python: brackets and texts as written', /x = \(2 \+ 3\) \* 4/.test(res.find(c => c.id === 'p2').py) && /full = first \+ " " \+ last/.test(res.find(c => c.id === 't6').py),
    res.find(c => c.id === 't6').py);

  // links: an old line {a, op, b} still loads; broken lines (odd length, unknown operation, brackets 3 deep, 7 values) are dropped
  const links = await page.evaluate(() => {
    known = new Set(['v1']);
    const s = x => JSON.stringify(sanitize([x]));
    const out = {
      old: s({ t: 'asg', v: 'v1', a: '$v1', op: '+', b: 1 }), oldNone: s({ t: 'asg', v: 'v1', a: 7 }),
      dec: s({ t: 'asg', v: 'v1', x: [2.5, '*', 2] }), txt: s({ t: 'asg', v: 'v1', x: [{ s: 'سارة\u202e' }] }),
      odd: s({ t: 'asg', v: 'v1', x: [1, '+'] }), badop: s({ t: 'asg', v: 'v1', x: [1, '^', 2] }),
      deep: s({ t: 'asg', v: 'v1', x: [{ p: [{ p: [{ p: [{ p: [{ p: [1] }] }] }] }] }] }), many: s({ t: 'asg', v: 'v1', x: Array.from({ length: 25 }, (_, i) => i % 2 ? '+' : 1) }),
      src: s({ t: 'asg', v: 'v1', x: [0], src: ['(', { v: 'v1' }, ' + ٢٫٥) × 2.0'] }), srcBad: s({ t: 'asg', v: 'v1', x: [7], src: ['2 + ', { v: 'zz' }, ' + (1'] }),
      srcEvil: s({ t: 'asg', v: 'v1', x: [0], src: ['1 + «a\u202eb»', { v: 'v1', x: 1 }, 5, null, { p: 1 }] }),
      huge: s({ t: 'asg', v: 'v1', x: [1e300] }), unknownVar: s({ t: 'asg', v: 'v1', x: ['$zz', '+', 1] }),
      qtxt: JSON.stringify(sanitize([{ t: 'if', k: 'eq', on: '$v1', n: { s: 'سارة' }, body: [], alt: [] }])[0].n),
    };
    known = new Set(); return out;
  });
  ok('link: old «age = age + 1» loads as one line', links.old === '[{"t":"asg","v":"v1","x":["$v1","+",1]}]', links.old);
  ok('link: old «age = 7» loads', links.oldNone === '[{"t":"asg","v":"v1","x":[7]}]', links.oldNone);
  ok('link: a decimal stays 2.5', links.dec.includes('[2.5,"*",2]'), links.dec);
  ok('link: a text is cleaned (no direction marks)', links.txt.includes('"s":"سارة"') && !links.txt.includes('\u202e'), links.txt);
  for (const k of ['odd', 'badop', 'deep', 'many', 'unknownVar']) ok(`link: broken line (${k}) becomes «= 0»`, links[k] === '[{"t":"asg","v":"v1","x":[0]}]', links[k]);
  ok('link: a huge number is kept at the limit', links.huge.includes('1000000000000000'), links.huge);
  ok('link: a typed box is read again: (age + ٢٫٥) × 2.0', links.src.includes('"x":[{"p":["$v1","+",2.5]},"*",{"f":2}]') && links.src.includes('"src":["(",{"v":"v1"}," + ٢٫٥) × 2.0"]'), links.src);
  ok('link: an unknown variable in the box is dropped; an open bracket keeps the red message', /"bad":/.test(links.srcBad) && !links.srcBad.includes('zz'), links.srcBad);
  ok('link: the box keeps only texts and known variables; direction marks are removed', !links.srcEvil.includes('\u202e') && !links.srcEvil.includes('‮') && links.srcEvil.includes('{"v":"v1"}') && !links.srcEvil.includes('"p"'), links.srcEvil);
  ok('link: a question may compare with a text', links.qtxt === '{"s":"سارة"}', links.qtxt);

  // numbers typed in ANY language's digits (owner, 19 Dec 2026): accepted, and refused when they are not a number
  const NUMS = [['12', 12], ['٢٫٥', 2.5], ['١٢٣', 123], ['۳', 3], ['۱۲.۵', 12.5], ['३', 3], ['१०.२५', 10.25], ['১২', 12], ['１２．５', 12.5],
    ['−٧', -7], ['-0.5', -0.5], [' 7 ', 7], ['\u200f٥', 5], ['5.', 5], ['.5', 0.5], ['௧௦', 10], ['๓', 3], ['၅', 5], ['𝟗', 9], ['٠', 0], ['1٢', 12],
    ['', null], ['abc', null], ['五', null], ['1.2.3', null], ['1,000', null], ['١٬٠٠٠', null], ['12a', null], ['--5', null], ['1 2', null],
    ['Ⅻ', null], ['½', null], ['²', null], ['١٫٢٫٣', null], ['1e5', null], ['Infinity', null], ['NaN', null], ['0x10', null], ['+', null], ['.', null]];
  const got = await page.evaluate(list => list.map(([s]) => readNum(s)), NUMS);
  NUMS.forEach(([s, want], i) => ok(`number typed «${s}» -> ${want === null ? 'refused' : want}`, got[i] === want, `got ${got[i]}`));
  // every decimal digit of Unicode (\p{Nd}, about 700 in 70 scripts) has the value Python's unicodedata.decimal() gives it
  const nd = await page.evaluate(() => { const o = {}; for (let cp = 0; cp < 0x110000; cp++) { if (cp >= 0xD800 && cp <= 0xDFFF) continue; const c = String.fromCodePoint(cp); if (ND.test(c)) o[cp] = readNum(c); } return o; });
  const ndFile = PYD + 'nd.json'; fs.writeFileSync(ndFile, JSON.stringify(nd));
  const ndPy = spawnSync('python3', ['-c', 'import json,sys,unicodedata as u\nd=json.load(open(sys.argv[1]))\nb=[k for k,v in d.items() if u.category(chr(int(k)))=="Nd" and u.decimal(chr(int(k)))!=v]\nn=sum(1 for k in d if u.category(chr(int(k)))=="Nd")\nprint(n,len(b),b[:5])', ndFile], { encoding: 'utf8' }).stdout.trim().split(' ');
  ok(`all Unicode digits: the page reads each one as Python does (${ndPy[0]} digits compared)`, +ndPy[0] > 600 && ndPy[1] === '0', ndPy.join(' '));
  // typed in the boxes themselves: the «=» box (key by key) and a «تقدّم» box; a wrong entry is refused kindly
  await page.evaluate(() => { vars = [{ id: 'v1', name: 'س', code: 'x' }]; prog = [ASG('v1', 1), FD(10)]; render(); });
  const typeBox = async t => {
    await page.focus('#prog .blk.asg .xbox'); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
    await page.keyboard.type(t); await page.$eval('#prog .blk.asg .xbox', e => e.blur());
    return page.evaluate(() => { renderCode(); const b = prog[0]; const m = document.getElementById('xvmenu'); const r = { x: JSON.stringify(b.x), py: (pyProgram().match(/^x = .*$/m) || [''])[0], bad: b.bad ? b.bad.err[0] : '', menu: !!m && !m.hidden, box: document.querySelector('#prog .blk.asg .xbox').textContent }; if (m) m.hidden = true; return r; });
  };
  const T1 = {};
  for (const t of ['٢٫٥', '۱۲', '३.५', '１００', '2.0', '-٥ + ١', '五', '1.2.3']) T1[t] = await typeBox(t);
  ok('box: «٢٫٥» -> 2.5, Python x = 2.5', T1['٢٫٥'].x === '[2.5]' && /^x = 2\.5/.test(T1['٢٫٥'].py), JSON.stringify(T1['٢٫٥']));
  ok('box: Persian «۱۲» -> 12, Hindi «३.५» -> 3.5, full width «１００» -> 100', T1['۱۲'].x === '[12]' && T1['३.५'].x === '[3.5]' && T1['１００'].x === '[100]', JSON.stringify([T1['۱۲'], T1['३.५'], T1['１００']]));
  ok('box: «2.0» stays a decimal: Python x = 2.0', T1['2.0'].x === '[{"f":2}]' && T1['2.0'].py === 'x = 2.0', JSON.stringify(T1['2.0']));
  ok('box: «-٥ + ١» -> -5 + 1', T1['-٥ + ١'].x === '[-5,"+",1]', JSON.stringify(T1['-٥ + ١']));
  ok('box: «五» is a letter (not a digit): not written, the list of variables opens', T1['五'].box === '' && T1['五'].menu, JSON.stringify(T1['五']));
  ok('box: «1.2.3» gets a kind message (one decimal point)', /نقطة عشرية واحدة/.test(T1['1.2.3'].bad), JSON.stringify(T1['1.2.3']));
  const typed = await page.evaluate(() => {
    const put = (sel, v) => { const i = document.querySelector(sel); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); return document.querySelector(sel).value; };
    const py = () => { renderCode(); return pyProgram(); };
    const r = {};
    r.fd = put('#prog .blk.fd input[data-k="n"]', '٥٠'); r.fdPy = /t\.forward\(50\)/.test(py());
    r.fdBad = put('#prog .blk.fd input[data-k="n"]', 'ten'); r.toast = document.getElementById('toast').textContent;
    document.querySelector('#prog .blk.fd input[data-k="n"]').focus();   // the number window opens (owner chose 3-A, 19 Dec 2026)
    bump(document.querySelector('#numpop [data-step]:not([data-step^="-"])')); closePop();
    r.step = document.querySelector('#prog .blk.fd input[data-k="n"]').value;
    return r;
  });
  ok('«تقدّم» box: «٥٠» -> 50, Python t.forward(50); «ten» refused (50 stays, a kind note); ＋ still steps', typed.fd === '50' && typed.fdPy && typed.fdBad === '50' && /رقمًا فقط/.test(typed.toast) && +typed.step > 50, JSON.stringify(typed));

  // the same error messages in English name the same Python errors
  await page.goto(URL0 + '?lang=en', { waitUntil: 'networkidle0' });
  const en = await page.evaluate(() => {
    const V = [{ id: 'v1', name: 'name', code: 'name' }, { id: 'v2', name: 'x', code: 'x' }];
    const run = p => compile(p, null, 1, V).err;
    return [run([ASG('v1', TX('Sara')), ASG('v2', '$v1', '+', 1)]), run([ASG('v1', TX('5')), ASG('v1', '$v1', '+', 1)]), run([ASG('v2', 1, '/', 0)]),
      run([ASG('v1', TX('Sara')), FD('$v1')]), run([ASG('v1', TX('Sara')), IFX(Q('lt', 3, '$v1'), [])])];
  });
  ok('English: text + number', /cannot add a text/.test(en[0]) && /TypeError/.test(en[0]), en[0]);
  ok('English: «5» is a text', /Remove the marks/.test(en[1]) && /TypeError/.test(en[1]), en[1]);
  ok('English: ÷ 0', /divide by zero/.test(en[2]) && /ZeroDivisionError/.test(en[2]), en[2]);
  ok('English: forward needs a number', /needs a number/.test(en[3]) && /TypeError/.test(en[3]), en[3]);
  ok('English: text < number', /cannot compare/.test(en[4]) && /TypeError/.test(en[4]), en[4]);
  await page.goto(URL0 + '?lang=ar', { waitUntil: 'networkidle0' });

  // the variables panel: a text between «», a decimal as Python shows it
  const panel = await page.evaluate(() => {
    vars = [{ id: 'v1', name: 'الاسم', code: 'name' }, { id: 'v2', name: 'الزاوية', code: 'angle' }];
    prog = [ASG('v1', TX('سارة')), ASG('v2', 360, '/', 4)]; render(); $('run').click();
    return new Promise(r => setTimeout(() => r(document.body.innerText), 1500));
  });
  ok('panel: a text shows between «»', panel.includes('«سارة»'), panel.slice(0, 300));
  ok('panel: 360 ÷ 4 shows 90.0', panel.includes('90.0'), panel.slice(0, 300));
  ok('no page errors', !errs.length, errs.join(' | '));
  await browser.close();
  fs.writeFileSync(OUT + 'vars_cases.txt', R.join('\n') + '\n');
  R.forEach(l => console.log(l));
  const bad = R.filter(l => l.startsWith('FAIL')).length;
  console.log(`vars_cases: ${R.length - bad} of ${R.length} passed (${res.length} cases, each page vs Python)`);
  process.exit(bad ? 1 : 0);
})();
