export const products = [
 ['mr-v','Mr. V Water','Water','Mr. V',1700,'water','75cl'],
 ['cway','CWAY Water','Water','CWAY',1600,'water',''],
 ['eva','Eva Water Big','Water','Eva',3800,'water',''],
 ['aquavie','Aquavie Water','Water','Aquavie',1450,'water',''],
 ['coke','Coke / Fanta / Sprite','Soft drinks','Coca-Cola',4600,'cola',''],
 ['coke35','Coke 35cl','Soft drinks','Coca-Cola',2900,'cola','35cl'],
 ['pulpy-big','Pulpy Big','Juices','Coca-Cola',6500,'juice',''],
 ['pulpy-small','Pulpy Small','Juices','Coca-Cola',null,'juice',''],
 ['predator','Predator','Energy drinks','Coca-Cola',5000,'energy',''],
 ['pepsi','Pepsi 60cl','Soft drinks','Pepsi',4300,'cola','60cl'],
 ['komando-big','Komando Big','Energy drinks','Pepsi',4500,'energy',''],
 ['komando-small','Komando Small','Energy drinks','Pepsi',3200,'energy',''],
 ['maca','Maca','Energy drinks','CWAY',4500,'juice',''],
 ['nutrimilk','Nutrimilk Big','Juices','CWAY',5700,'milk',''],
 ['maltina-can','Maltina Can','Malt drinks','Maltina',14000,'can',''],
 ['maltina-pet','Maltina PET','Malt drinks','Maltina',5400,'malt',''],
 ['fearless-big','Fearless Big','Energy drinks','Bigi',4500,'energy',''],
 ['fearless-small','Fearless Small','Energy drinks','Bigi',3200,'energy',''],
 ['bigi','Bigi 35cl','Soft drinks','Bigi',2250,'juice','35cl'],
 ['american60','American Cola 60cl','Soft drinks','American Cola',3800,'cola','60cl'],
 ['american35','American Cola 35cl','Soft drinks','American Cola',2300,'cola','35cl'],
 ['lacasera','La Casera 35cl','Soft drinks','La Casera',2400,'juice','35cl'],
 ['dudu-milk','Dudu Milk / Yoghurt','Juices','Dudu',7100,'milk',''],
 ['dudu-big','Dudu Juice Big','Juices','Dudu',null,'juice',''],
 ['dudu-small','Dudu Juice Small','Juices','Dudu',null,'juice',''],
 ['bobo','BB Star / Bobo','Juices','Viju',5100,'milk',''],
 ['viju-yoghurt','Viju Yoghurt','Juices','Viju',null,'milk',''],
 ['viju-wheat','Viju Wheat','Juices','Viju',null,'milk','']
].map(([id,name,category,brand,price,art,size])=>({id,name,category,brand,price,art,size,unit:'Pack',packCount:({'maltina-can':24,'pulpy-big':6,'pulpy-small':12,'dudu-big':24,'dudu-small':24,bobo:24})[id]||12}));
// The source sheet gives no bottle size for Mr. V; do not infer one.
products[0].size='';
export const money=n=>new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:0}).format(n);
