const db = require('./models');
const fs = require('fs');
const os = require('os');
const path = require('path');

const mapping = [
    {
        "majorID":  1,
        "databaseMajorName":  "أصول الدين",
        "facultyName":  "كلية الشريعة"
    },
    {
        "majorID":  2,
        "databaseMajorName":  "أصول الدين فرعي لغة عربية",
        "facultyName":  "كلية الشريعة"
    },
    {
        "majorID":  3,
        "databaseMajorName":  "أنظمة المعلومات الإدارية",
        "facultyName":  "كلية تكنولوجيا المعلومات والذكاء الاصطناعي"
    },
    {
        "majorID":  4,
        "databaseMajorName":  "أنظمة المعلومات الحاسوبية",
        "facultyName":  "كلية تكنولوجيا المعلومات والذكاء الاصطناعي"
    },
    {
        "majorID":  5,
        "databaseMajorName":  "إدارة الأعمال والريادة",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  6,
        "databaseMajorName":  "إدارة المعلومات الصحية",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  7,
        "databaseMajorName":  "الأحياء البيوتكنولوجيا",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  8,
        "databaseMajorName":  "الأمن السيبراني",
        "facultyName":  "كلية تكنولوجيا المعلومات والذكاء الاصطناعي"
    },
    {
        "majorID":  9,
        "databaseMajorName":  "الإذاعة والتلفزيون",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  10,
        "databaseMajorName":  "الإستثمار والتطوير العقاري",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  11,
        "databaseMajorName":  "الإنتاج الحيواني وصحة الحيوان",
        "facultyName":  "كلية الطب البيطري والهندسة الزراعية"
    },
    {
        "majorID":  12,
        "databaseMajorName":  "الإنتاج النباتي والوقاية",
        "facultyName":  "كلية الطب البيطري والهندسة الزراعية"
    },
    {
        "majorID":  13,
        "databaseMajorName":  "الاتصال والإعلام الرقمي",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  14,
        "databaseMajorName":  "الاتصال والتسويق الرقمي",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  15,
        "databaseMajorName":  "الاقتصاد الرقمي والتجارة الإلكترونية",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  16,
        "databaseMajorName":  "البصريات",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  17,
        "databaseMajorName":  "التاريخ",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  18,
        "databaseMajorName":  "التخدير والإنعاش التقني",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  19,
        "databaseMajorName":  "التربية الرياضية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  20,
        "databaseMajorName":  "التصميم الجرافيكي الرقمي",
        "facultyName":  "كلية الفنون الجميلة"
    },
    {
        "majorID":  21,
        "databaseMajorName":  "التصميم الداخلي الرقمي",
        "facultyName":  "كلية الفنون الجميلة"
    },
    {
        "majorID":  22,
        "databaseMajorName":  "التصوير الطبي",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  23,
        "databaseMajorName":  "التعليم الجامع والتربية الخاصة",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  24,
        "databaseMajorName":  "التغذية السريرية",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  25,
        "databaseMajorName":  "التغذية والتصنيع الغذائي",
        "facultyName":  "كلية الطب البيطري والهندسة الزراعية"
    },
    {
        "majorID":  26,
        "databaseMajorName":  "التكنولوجيا المالية",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  27,
        "databaseMajorName":  "التمريض",
        "facultyName":  "كلية التمريض"
    },
    {
        "majorID":  28,
        "databaseMajorName":  "الجغرافيا",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  29,
        "databaseMajorName":  "الخدمة الإجتماعية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  30,
        "databaseMajorName":  "الذكاء الاصطناعي وعلم البيانات",
        "facultyName":  "كلية تكنولوجيا المعلومات والذكاء الاصطناعي"
    },
    {
        "majorID":  31,
        "databaseMajorName":  "الرياضيات",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  32,
        "databaseMajorName":  "الرياضيات وعلم البيانات",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  33,
        "databaseMajorName":  "السياحة والآثار",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  34,
        "databaseMajorName":  "الصيدلة",
        "facultyName":  "كلية الصيدلة"
    },
    {
        "majorID":  35,
        "databaseMajorName":  "الطب البشري",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  36,
        "databaseMajorName":  "الطب البيطري",
        "facultyName":  "كلية الطب البيطري والهندسة الزراعية"
    },
    {
        "majorID":  37,
        "databaseMajorName":  "العلاج الطبيعي",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  38,
        "databaseMajorName":  "العلاقات العامة والاتصالات الإستراتيجية",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  39,
        "databaseMajorName":  "العلوم الحياتية",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  40,
        "databaseMajorName":  "العلوم السياسية وإدارة الدولة",
        "facultyName":  "كلية القانون والعلوم السياسية"
    },
    {
        "majorID":  41,
        "databaseMajorName":  "العلوم الطبية الحيوية",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  42,
        "databaseMajorName":  "العلوم الطبية المخبرية",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  43,
        "databaseMajorName":  "العلوم المالية والمصرفية",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  44,
        "databaseMajorName":  "العناية التنفسية",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  45,
        "databaseMajorName":  "الفقه والتشريع",
        "facultyName":  "كلية الشريعة"
    },
    {
        "majorID":  46,
        "databaseMajorName":  "الفن التعبيري العلاجي",
        "facultyName":  "كلية الفنون الجميلة"
    },
    {
        "majorID":  47,
        "databaseMajorName":  "الفيزياء",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  48,
        "databaseMajorName":  "القانون",
        "facultyName":  "كلية القانون والعلوم السياسية"
    },
    {
        "majorID":  49,
        "databaseMajorName":  "القبالة",
        "facultyName":  "كلية التمريض"
    },
    {
        "majorID":  50,
        "databaseMajorName":  "الكيمياء",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  51,
        "databaseMajorName":  "الكيمياء التطبيقية",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  52,
        "databaseMajorName":  "الكيمياء التطبيقية فرعي كيمياء صناعية",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  53,
        "databaseMajorName":  "اللغة الانجليزية وآدابها",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  54,
        "databaseMajorName":  "اللغة العربية وآدابها",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  55,
        "databaseMajorName":  "اللغة الفرنسية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  56,
        "databaseMajorName":  "المحاسبة",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  57,
        "databaseMajorName":  "الهندسة الزراعية",
        "facultyName":  "كلية الطب البيطري والهندسة الزراعية"
    },
    {
        "majorID":  58,
        "databaseMajorName":  "الهندسة الصناعية",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  59,
        "databaseMajorName":  "الهندسة الكهربائية",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  60,
        "databaseMajorName":  "الهندسة الكيميائية",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  61,
        "databaseMajorName":  "الهندسة الكيميائية- فرعي هندسة صيدلانية",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  62,
        "databaseMajorName":  "الهندسة المدنية",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  63,
        "databaseMajorName":  "الهندسة المعمارية",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  64,
        "databaseMajorName":  "الهندسة الميكانيكية",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  65,
        "databaseMajorName":  "برنامج القانون -فرعي دراسات قانونية باللغة العبرية",
        "facultyName":  "كلية القانون والعلوم السياسية"
    },
    {
        "majorID":  66,
        "databaseMajorName":  "بكالوريوس في الرياضة العلاجية واعادة التأهيل",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  67,
        "databaseMajorName":  "تصميم الأزياء",
        "facultyName":  "كلية الفنون الجميلة"
    },
    {
        "majorID":  68,
        "databaseMajorName":  "تصميم الألعاب",
        "facultyName":  "كلية الفنون الجميلة"
    },
    {
        "majorID":  69,
        "databaseMajorName":  "تقنيات التشخيص الجزيئي",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  70,
        "databaseMajorName":  "تقنيات الصوت والإنتاج الموسيقي",
        "facultyName":  "كلية الفنون الجميلة"
    },
    {
        "majorID":  71,
        "databaseMajorName":  "تكنولوجيا التروية القلبية",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  72,
        "databaseMajorName":  "تكنولوجيا الخزف وتصميم الجداريات",
        "facultyName":  "كلية الفنون الجميلة"
    },
    {
        "majorID":  73,
        "databaseMajorName":  "تكنولوجيا الفنون البصرية",
        "facultyName":  "كلية الفنون الجميلة"
    },
    {
        "majorID":  74,
        "databaseMajorName":  "تكنولوجيا الفيزياء التطبيقية",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  75,
        "databaseMajorName":  "تكنولوجيا مختبرات الأسنان",
        "facultyName":  "كلية طب وجراحة الفم والاسنان"
    },
    {
        "majorID":  76,
        "databaseMajorName":  "دكتور صيدلي",
        "facultyName":  "كلية الصيدلة"
    },
    {
        "majorID":  77,
        "databaseMajorName":  "دكتور في طب وجراحة الفم والأسنان",
        "facultyName":  "كلية طب وجراحة الفم والاسنان"
    },
    {
        "majorID":  78,
        "databaseMajorName":  "ذكاء الأعمال",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  79,
        "databaseMajorName":  "رئيسي التاريخ / فرعي تربية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  80,
        "databaseMajorName":  "رئيسي الجغرافيا / فرعي جيوماتكس",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  81,
        "databaseMajorName":  "رئيسي الرياضيات / فرعي إحصاء",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  82,
        "databaseMajorName":  "رئيسي الرياضيات / فرعي تربية",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  83,
        "databaseMajorName":  "رئيسي السياحة / فرعي إدارة فنادق",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  84,
        "databaseMajorName":  "رئيسي السياحة / فرعي إدارة وتنقيب المواقع الاثرية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  85,
        "databaseMajorName":  "رئيسي السياحة / فرعي حجز وسفر",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  86,
        "databaseMajorName":  "رئيسي الفيزياء / فرعي الكترونيات",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  87,
        "databaseMajorName":  "رئيسي القانون / فرعي العلاقات الدولية",
        "facultyName":  "كلية القانون والعلوم السياسية"
    },
    {
        "majorID":  88,
        "databaseMajorName":  "رئيسي اللغة الإنجليزية وآدابها / فرعي إعداد معلمي اللغة العربية للناطقين بغيرها",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  89,
        "databaseMajorName":  "رئيسي اللغة الإنجليزية وآدابها / فرعي اللغة الإنجليزية للأغراض الخاصة",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  90,
        "databaseMajorName":  "رئيسي اللغة الإنجليزية وآدابها / فرعي اللغة العبرية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  91,
        "databaseMajorName":  "رئيسي اللغة الإنجليزية وآدابها / فرعي ترجمة",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  92,
        "databaseMajorName":  "رئيسي اللغة الانجليزية وآدابها / فرعي الدراسات الأمريكية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  93,
        "databaseMajorName":  "رئيسي اللغة الانجليزية وآدابها / فرعي اللغة الفرنسية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  94,
        "databaseMajorName":  "رئيسي اللغة الانجليزية وآدابها / فرعي تربية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  95,
        "databaseMajorName":  "رئيسي اللغة العربية وآدابها / فرعي إعداد معلمي اللغة العربية للناطقين بغيرها",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  96,
        "databaseMajorName":  "رئيسي اللغة العربية وآدابها / فرعي اللغة العبرية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  97,
        "databaseMajorName":  "رئيسي اللغة العربية وآدابها / فرعي تربية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  98,
        "databaseMajorName":  "رئيسي اللغة الفرنسية / فرعي إعداد معلمي اللغة العربية للناطقين بغيرها",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  99,
        "databaseMajorName":  "رئيسي اللغة الفرنسية / فرعي اللغة الانجليزية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  100,
        "databaseMajorName":  "رئيسي اللغة الفرنسية / فرعي اللغة العبرية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  101,
        "databaseMajorName":  "رئيسي الهندسة الميكانيكية / فرعي هندسة المركبات",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  102,
        "databaseMajorName":  "رئيسي رياضيات / فرعي التأمين",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  103,
        "databaseMajorName":  "رئيسي علم النفس / فرعي إرشاد نفسي",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  104,
        "databaseMajorName":  "رئيسي فرنسي / فرعي العلاقات العامة",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  105,
        "databaseMajorName":  "رئيسي فيزياء / فرعي تربية",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  106,
        "databaseMajorName":  "رئيسي كيمياء / فرعي تربية",
        "facultyName":  "كلية العلوم"
    },
    {
        "majorID":  107,
        "databaseMajorName":  "رياض أطفال",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  108,
        "databaseMajorName":  "صحافة الوسائط المتعددة",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  109,
        "databaseMajorName":  "صحة الاسنان",
        "facultyName":  "كلية طب وجراحة الفم والاسنان"
    },
    {
        "majorID":  110,
        "databaseMajorName":  "صناعة المحتوى والإعلام",
        "facultyName":  "كلية الأعمال والإتصال"
    },
    {
        "majorID":  111,
        "databaseMajorName":  "علم الحاسوب",
        "facultyName":  "كلية تكنولوجيا المعلومات والذكاء الاصطناعي"
    },
    {
        "majorID":  112,
        "databaseMajorName":  "علم الحاسوب في سوق العمل",
        "facultyName":  "كلية تكنولوجيا المعلومات والذكاء الاصطناعي"
    },
    {
        "majorID":  113,
        "databaseMajorName":  "علوم السمع والنطق",
        "facultyName":  "كلية الطب البشري والعلوم الطبية المساندة"
    },
    {
        "majorID":  114,
        "databaseMajorName":  "مستحضرات تجميل والعناية بالبشرة",
        "facultyName":  "كلية الصيدلة"
    },
    {
        "majorID":  115,
        "databaseMajorName":  "مصارف اسلامية",
        "facultyName":  "كلية الشريعة"
    },
    {
        "majorID":  116,
        "databaseMajorName":  "معلم المرحلة الأساسية الدنيا",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  117,
        "databaseMajorName":  "معلم المرحلة الأساسية العليا - تعليم اجتماعيات",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  118,
        "databaseMajorName":  "معلم المرحلة الأساسية العليا - تعليم التكنولوجيا",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  119,
        "databaseMajorName":  "معلم المرحلة الأساسية العليا - تعليم الرياضيات",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  120,
        "databaseMajorName":  "معلم المرحلة الأساسية العليا - تعليم العلوم",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  121,
        "databaseMajorName":  "معلم المرحلة الأساسية العليا -تعليم اللغة الإنجليزية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  122,
        "databaseMajorName":  "معلم المرحلة الأساسية العليا – تعليم اللغة العربية",
        "facultyName":  "كلية العلوم الإنسانية والتربوية"
    },
    {
        "majorID":  123,
        "databaseMajorName":  "هندسة البناء",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  124,
        "databaseMajorName":  "هندسة التخطيط وتكنولوجيا المدن",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  125,
        "databaseMajorName":  "هندسة الحاسوب",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  126,
        "databaseMajorName":  "هندسة الشبكات والأنظمة الذكية",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  127,
        "databaseMajorName":  "هندسة الطاقة والبيئة",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  128,
        "databaseMajorName":  "هندسة المساحة والجيوماتكس",
        "facultyName":  "كلية الهندسة"
    },
    {
        "majorID":  129,
        "databaseMajorName":  "هندسة الميكاترونكس",
        "facultyName":  "كلية الهندسة"
    }
];

async function run() {
    await db.sequelize.authenticate();

    const majors = await db.major.findAll({
        attributes: ['majorID', 'majorName', 'facultyID'],
        raw: true
    });

    const dbById = new Map(majors.map(m => [m.majorID, m]));

    const invalid = mapping.filter(m =>
        !dbById.has(m.majorID) ||
        dbById.get(m.majorID).majorName !== m.databaseMajorName
    );

    if (invalid.length || majors.length !== mapping.length) {
        throw new Error('Database changed since snapshot. Stopped safely.');
    }

    const groups = {};
    for (const item of mapping) {
        groups[item.facultyName] = (groups[item.facultyName] || 0) + 1;
    }

    console.log('\n===== READ-ONLY PREVIEW =====');
    console.log('Majors verified:', mapping.length);
    console.log('Official faculties:', Object.keys(groups).length);

    for (const [name, count] of Object.entries(groups)) {
        console.log(`${name}: ${count}`);
    }

    if (!process.argv.includes('--apply')) {
        console.log('\nPREVIEW ONLY. Database was NOT modified.');
        console.log('After reviewing, use: node seed-official-faculties.js --apply');
        return;
    }

    const facultiesBefore = await db.faculty.findAll({ raw: true });
    const backupPath = path.join(
        os.homedir(),
        'Downloads',
        `najah-faculty-backup-${Date.now()}.json`
    );

    fs.writeFileSync(backupPath, JSON.stringify({
        createdAt: new Date().toISOString(),
        faculties: facultiesBefore,
        majors
    }, null, 2), 'utf8');

    console.log('Database backup:', backupPath);

    await db.sequelize.transaction(async transaction => {
        const facultyIds = new Map();

        for (const facultyName of Object.keys(groups)) {
            const [faculty] = await db.faculty.findOrCreate({
                where: { facultyName },
                defaults: { adminID: null },
                transaction
            });

            facultyIds.set(facultyName, faculty.facultyID);
        }

        for (const item of mapping) {
            const [updated] = await db.major.update(
                { facultyID: facultyIds.get(item.facultyName) },
                {
                    where: { majorID: item.majorID },
                    transaction
                }
            );

            if (updated !== 1) {
                throw new Error(`Failed updating major ${item.majorID}`);
            }
        }
    });

    console.log('\nSUCCESS: Existing majors linked to official faculties.');
    console.log('No majors deleted or inserted.');
    console.log('The old generic faculty was not deleted.');
}

run()
    .catch(error => {
        console.error('ERROR:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await db.sequelize.close();
    });
