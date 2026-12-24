// الموديلات والألوان. صورة كل لون: img/<id>-<color>.webp
const C={black:['أسود','#26272a'],white:['أبيض','#f4f3ef'],green:['أخضر','#aee1cd'],yellow:['أصفر','#fbe27a'],purple:['بنفسجي','#d1cddb'],red:['أحمر','#ba0c2e'],
spacegray:['رمادي فلكي','#535150'],silver:['فضي','#e4e4e2'],gold:['ذهبي','#f2d9bd'],midnightgreen:['أخضر داكن','#4e5851'],blue:['أزرق','#3f6f96'],graphite:['غرافيت','#54524f'],
pacificblue:['أزرق باسيفيك','#2f5a73'],midnight:['سماوي داكن','#232a31'],starlight:['ضوء النجوم','#faf4e8'],pink:['وردي','#f6cfd0'],sierrablue:['أزرق سييرا','#a7c1d9'],alpinegreen:['أخضر جبلي','#576856'],
spaceblack:['أسود فلكي','#33312f'],deeppurple:['بنفسجي غامق','#594f63'],natural:['تيتانيوم طبيعي','#bab4a9'],desert:['تيتانيوم صحراوي','#c6a78e'],teal:['أزرق مخضر','#a5c8c6'],ultramarine:['ألترامارين','#8f9fe8'],
mistblue:['أزرق ضبابي','#a6b8d6'],sage:['أخضر مريمي','#aab59a'],lavender:['لافندر','#dccfe4'],cloudwhite:['أبيض سحابي','#f5f5f3'],lightgold:['ذهبي فاتح','#efe3cd'],skyblue:['أزرق سماوي','#d2e2ee'],
orange:['برتقالي كوني','#e0723a'],deepblue:['أزرق غامق','#34405a'],glacier:['جليدي','#c3d6e4'],burgundy:['عنابي','#5d1a2c'],cream:['كريمي','#efe7d8'],gray:['رمادي تيتانيوم','#8d8b88'],violet:['بنفسجي تيتانيوم','#5b566e'],
citrus:['برتقالي','#f08a4b'],lightblue:['أزرق','#a9c6ea'],royal:['أزرق','#2a49c4'],titanium:['تيتانيوم','#9c9a95'],ash:['رصاصي','#bcbec1'],cyan:['أزرق سماوي','#bfe5da'],lime:['أخضر','#d3e6a6'],dgray:['رمادي','#5b5d62']};
const M=(id,name,cat,colors,sizes)=>({id,name,cat,colors:colors.split(' '),sizes:sizes.split(' ')});
const T='128GB 256GB 512GB 1TB',S='128GB 256GB 512GB',O='64GB 128GB 256GB',P='64GB 256GB 512GB';
const CATALOG=[
M('iphone-18-pro-max','iPhone 18 Pro Max','18','burgundy glacier silver black','256GB 512GB 1TB 2TB'),
M('iphone-18-pro','iPhone 18 Pro','18','burgundy glacier silver black','256GB 512GB 1TB 2TB'),
M('iphone-17-pro-max','iPhone 17 Pro Max','17','orange deepblue silver','256GB 512GB 1TB 2TB'),
M('iphone-17-pro','iPhone 17 Pro','17','orange deepblue silver','256GB 512GB 1TB'),
M('iphone-air','iPhone Air','17','skyblue lightgold cloudwhite spaceblack','256GB 512GB 1TB'),
M('iphone-17','iPhone 17','17','lavender mistblue sage white black','256GB 512GB'),
M('iphone-17e','iPhone 17e','17','pink white black','256GB 512GB'),
M('iphone-16-pro-max','iPhone 16 Pro Max','16','desert natural white black','256GB 512GB 1TB'),
M('iphone-16-pro','iPhone 16 Pro','16','desert natural white black',T),
M('iphone-16-plus','iPhone 16 Plus','16','ultramarine teal pink white black',S),
M('iphone-16','iPhone 16','16','ultramarine teal pink white black',S),
M('iphone-16e','iPhone 16e','16','white black',S),
M('iphone-15-pro-max','iPhone 15 Pro Max','15','natural blue white black','256GB 512GB 1TB'),
M('iphone-15-pro','iPhone 15 Pro','15','natural blue white black',T),
M('iphone-15-plus','iPhone 15 Plus','15','pink yellow green blue black',S),
M('iphone-15','iPhone 15','15','pink yellow green blue black',S),
M('iphone-14-pro-max','iPhone 14 Pro Max','14','deeppurple gold silver spaceblack',T),
M('iphone-14-pro','iPhone 14 Pro','14','deeppurple gold silver spaceblack',T),
M('iphone-14-plus','iPhone 14 Plus','14','blue purple yellow midnight starlight red',S),
M('iphone-14','iPhone 14','14','blue purple yellow midnight starlight red',S),
{...M('iphone-13-pro-max-new','iPhone 13 Pro Max','13','sierrablue alpinegreen gold silver graphite',T),pic:'iphone-13-pro-max',cond:'جديد'},
{...M('iphone-13-pro-max','iPhone 13 Pro Max','13','sierrablue alpinegreen gold silver graphite',T)},
M('iphone-13-pro','iPhone 13 Pro','13','sierrablue alpinegreen gold silver graphite',T),
M('iphone-13','iPhone 13','13','pink blue midnight starlight green red',S),
M('iphone-13-mini','iPhone 13 mini','13','pink blue midnight starlight green red',S),
M('iphone-12-pro-max','iPhone 12 Pro Max','12','pacificblue gold graphite silver',S),
M('iphone-12-pro','iPhone 12 Pro','12','pacificblue gold graphite silver',S),
M('iphone-12','iPhone 12','12','blue green purple red white black',O),
M('iphone-12-mini','iPhone 12 mini','12','blue green purple red white black',O),
M('iphone-11-pro-max','iPhone 11 Pro Max','11','midnightgreen gold spacegray silver',P),
M('iphone-11-pro','iPhone 11 Pro','11','midnightgreen gold spacegray silver',P),
M('iphone-11','iPhone 11','11','purple green yellow red white black',O),
M('samsung-s24-ultra','Samsung S24 Ultra','samsung','gray black violet yellow',''),
M('samsung-s23-ultra','Samsung S23 Ultra','samsung','green black cream lavender',''),
M('samsung-s22-ultra','Samsung S22 Ultra','samsung','burgundy black white green',''),
{...M('samsung-a07','Samsung A07','samsung','dgray purple green',''),cond:'جديد'},
{...M('tecno-camon-50-ultra','Tecno Camon 50 Ultra 5G','tecno','citrus',''),cond:'جديد',more:1},
{...M('tecno-camon-50-pro','Tecno Camon 50 Pro 4G','tecno','purple',''),cond:'جديد',more:1},
{...M('tecno-pova-curve-2','Tecno Pova Curve 2 5G','tecno','purple silver titanium',''),cond:'جديد'},
{...M('tecno-pova-slim','Tecno Pova Slim 5G','tecno','lightblue white black',''),cond:'جديد'},
{...M('tecno-spark-50-pro','Tecno Spark 50 Pro','tecno','black',''),cond:'جديد',more:1},
{...M('tecno-spark-50-5g','Tecno Spark 50 5G','tecno','green deeppurple gold black',''),cond:'جديد'},
{...M('tecno-spark-50','Tecno Spark 50','tecno','royal purple pink',''),cond:'جديد',more:1},
{...M('tecno-spark-40-pro','Tecno Spark 40 Pro','tecno','green titanium',''),cond:'جديد',more:1},
{...M('tecno-spark-40','Tecno Spark 40','tecno','lightblue',''),cond:'جديد',more:1},
{...M('tecno-spark-40c','Tecno Spark 40C','tecno','lightblue',''),cond:'جديد',more:1},
{...M('tecno-spark-go-3','Tecno Spark Go 3','tecno','royal purple silver black',''),cond:'جديد'},
{...M('honor-x9d','Honor X9d 5G','honor','burgundy gold green black',''),cond:'جديد'},
{...M('honor-x8d','Honor X8d','honor','lightblue ash black',''),cond:'جديد'},
{...M('honor-x7e-plus','Honor X7e Plus','honor','citrus gold black',''),cond:'جديد'},
{...M('honor-x7e','Honor X7e','honor','citrus lightblue black',''),cond:'جديد'},
{...M('honor-x7d','Honor X7d','honor','gold ash black',''),cond:'جديد'},
{...M('honor-x6e','Honor X6e','honor','gold black',''),cond:'جديد'},
{...M('honor-x6c','Honor X6c','honor','cyan white',''),cond:'جديد'},
{...M('honor-x5c-plus','Honor X5c Plus','honor','cyan black',''),cond:'جديد'},
{...M('honor-x5c','Honor X5c','honor','lightblue black',''),cond:'جديد'},
{...M('honor-play-20c','Honor Play 20c','honor','lime black',''),cond:'جديد'},
{...M('honor-play-10','Honor Play 10','honor','purple black',''),cond:'جديد'},
{...M('infinix-note-60-ultra','Infinix Note 60 Ultra','infinix','red',''),cond:'جديد',more:1},
{...M('infinix-gt-50-pro','Infinix GT 50 Pro','infinix','red black',''),cond:'جديد',more:1},
{...M('infinix-note-60-pro-pininfarina','Infinix Note 60 Pro Pininfarina','infinix','black',''),cond:'جديد'},
{...M('infinix-note-60-pro','Infinix Note 60 Pro','infinix','citrus',''),cond:'جديد',more:1},
{...M('infinix-note-60','Infinix Note 60','infinix','cyan titanium',''),cond:'جديد',more:1},
{...M('infinix-note-60-edge','Infinix Note 60 Edge','infinix','midnightgreen citrus titanium',''),cond:'جديد',more:1},
{...M('infinix-hot-70-pro','Infinix Hot 70 Pro 5G','infinix','citrus cyan purple white black royal',''),cond:'جديد'},
{...M('infinix-hot-70','Infinix Hot 70','infinix','silver citrus',''),cond:'جديد',more:1},
{...M('infinix-smart-20','Infinix Smart 20','infinix','citrus black',''),cond:'جديد',more:1},
{...M('oscal-pad-200','Oscal Pad 200','oscal','lightblue',''),cond:'جديد'},
{...M('oscal-pad-100','Oscal Pad 100','oscal','lightblue',''),cond:'جديد'},
{...M('oscal-bolt-2','Oscal Bolt 2','oscal','dgray',''),cond:'جديد'},
{...M('oscal-pad-60-kids','Oscal Pad 60 Kids WiFi','oscal','lightblue',''),cond:'جديد'},
{...M('oscal-pad-30','Oscal Pad 30 WiFi','oscal','dgray',''),cond:'جديد'},
{...M('ipad-11','iPad 11','ipad','blue pink yellow silver',''),cond:'جديد'},
M('ipad-8','iPad 8','ipad','gold silver spacegray',''),
M('ipad-7','iPad 7','ipad','gold silver spacegray',''),
{...M('airpods-4','AirPods 4','audio','white',''),cond:'جديد'}];
// المعالج | الشاشة بالبوصة | الكاميرا الرئيسية بالميجابكسل
const SPEC=Object.fromEntries(`iphone-18-pro-max|A20 Pro|6.9|48
iphone-18-pro|A20 Pro|6.3|48
iphone-17-pro-max|A19 Pro|6.9|48
iphone-17-pro|A19 Pro|6.3|48
iphone-air|A19 Pro|6.5|48
iphone-17|A19|6.3|48
iphone-17e|A19|6.1|48
iphone-16-pro-max|A18 Pro|6.9|48
iphone-16-pro|A18 Pro|6.3|48
iphone-16-plus|A18|6.7|48
iphone-16|A18|6.1|48
iphone-16e|A18|6.1|48
iphone-15-pro-max|A17 Pro|6.7|48
iphone-15-pro|A17 Pro|6.1|48
iphone-15-plus|A16 Bionic|6.7|48
iphone-15|A16 Bionic|6.1|48
iphone-14-pro-max|A16 Bionic|6.7|48
iphone-14-pro|A16 Bionic|6.1|48
iphone-14-plus|A15 Bionic|6.7|12
iphone-14|A15 Bionic|6.1|12
iphone-13-pro-max|A15 Bionic|6.7|12
iphone-13-pro-max-new|A15 Bionic|6.7|12
iphone-13-pro|A15 Bionic|6.1|12
iphone-13|A15 Bionic|6.1|12
iphone-13-mini|A15 Bionic|5.4|12
iphone-12-pro-max|A14 Bionic|6.7|12
iphone-12-pro|A14 Bionic|6.1|12
iphone-12|A14 Bionic|6.1|12
iphone-12-mini|A14 Bionic|5.4|12
iphone-11-pro-max|A13 Bionic|6.5|12
iphone-11-pro|A13 Bionic|5.8|12
iphone-11|A13 Bionic|6.1|12
samsung-s24-ultra|Snapdragon 8 Gen 3|6.8|200
samsung-s23-ultra|Snapdragon 8 Gen 2|6.8|200
samsung-s22-ultra||6.8|108
ipad-8|A12 Bionic|10.2|8
ipad-7|A10 Fusion|10.2|8
tecno-camon-50-ultra|Dimensity 7400 Ultimate|6.78|50
tecno-camon-50-pro|Helio G200 Ultimate|6.78|50
tecno-pova-curve-2|Dimensity 7100|6.78|50
tecno-pova-slim|Dimensity 6400|6.78|50
tecno-spark-50-pro|Helio G100 Ultimate|6.78|50
tecno-spark-50-5g|Dimensity 6400|6.78|50
tecno-spark-50|Helio G81|6.78|50
tecno-spark-40-pro|Helio G100 Ultimate|6.78|50
tecno-spark-40||6.67|50
tecno-spark-40c|Helio G81|6.67|13
tecno-spark-go-3|Unisoc T7250|6.74|13
honor-x9d|Snapdragon 6 Gen 4|6.79|108
honor-x8d|Snapdragon 6s 4G Gen 2|6.77|108
honor-x7e-plus|Snapdragon 685|6.87|108
honor-x7e|Helio G81 Ultra|6.61|50
honor-x7d|Snapdragon 685|6.77|108
honor-x6e|Helio G81 Ultra|6.61|50
honor-x6c|Helio G81 Ultra|6.61|50
honor-x5c-plus|Helio G81|6.74|50
honor-x5c|Helio G81|6.74|50
honor-play-20c|Unisoc T610|6.78|13
samsung-a07|Helio G99|6.7|50
infinix-note-60-ultra|Dimensity 8400 Ultimate|6.78|200
infinix-gt-50-pro|Dimensity 8400 Ultimate|6.78|50
infinix-note-60-pro-pininfarina|Snapdragon 7s Gen 4|6.78|50
infinix-note-60-pro|Snapdragon 7s Gen 4|6.78|50
infinix-note-60|Dimensity 7400 Ultimate|6.78|50
infinix-note-60-edge|Dimensity 7100|6.78|50
infinix-hot-70-pro|Dimensity 7100|6.76|50
infinix-hot-70|Helio G100 Ultimate|6.78|50
infinix-smart-20|Helio G81 Ultimate|6.78|8
oscal-pad-200|Unisoc T7280|13.4|16
oscal-pad-100|Unisoc T615|12|16
oscal-bolt-2|Unisoc T7250|11|8
oscal-pad-60-kids|Allwinner A523|10.1|8
oscal-pad-30|Unisoc T310|10.1|8
ipad-11|A16|11|12
airpods-4|H2||
honor-play-10|Helio G81|6.74|13`.split('\n').map(l=>{const [id,...r]=l.split('|');return[id,r]}));
// عائلات الألوان للتصنيف باللون
const FAM=[['black','أسود ورمادي','#2b2b2e','black spacegray graphite midnight spaceblack gray ash dgray'],['white','أبيض وفضي','#f1f1ee','white silver starlight cloudwhite cream'],['blue','أزرق','#4d7fb0','blue pacificblue sierrablue ultramarine teal mistblue skyblue deepblue glacier lightblue royal cyan'],['green','أخضر','#5f7f68','green midnightgreen alpinegreen sage lime'],['gold','ذهبي وتيتانيوم','#d3b58f','gold lightgold natural desert yellow titanium'],['pink','وردي وبنفسجي','#c9a3cf','pink purple deeppurple lavender violet'],['red','أحمر وعنابي','#a3172f','red burgundy orange citrus']].map(([id,n,h,c])=>({id,n,h,c:c.split(' ')}));
// الحالة: 17 و18 جديد غير مفعّل، والباقي مستعمل شبه جديد درجة AA+
CATALOG.forEach(p=>{if(p.cond)p.note='جديد';
else if(p.cat=='17'||p.cat=='18'){p.cond='جديد';p.grade='غير مفعّل';p.note='جديد، غير مفعّل (Not Active)'}
else{p.cond='مستعمل';p.grade='AA+\u200e';p.note='مستعمل شبه جديد (Like New)، درجة AA+\u200e'}});
