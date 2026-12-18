// Offline Sony reference points (x,y), in the EXPORTED image, origin at upper left.
// Each entry is [x, y, reference frame in seconds, label]. A visible reference
// frame can precede an event if the gripper covers its target at that instant.
// Switch text and trigger times come from recordings.js, verified against
// subgoal_enter in switch_*/pnp/raw/keyframes/index.jsonl. Points are annotations.
const sonyTargets={
 E1:[[737,530,3.35,'Orange'],[718,419,3.35,'Plate'],[737,555,22.32,'Return spot'],[900,355,31.81,'Bowl'],[718,419,41.91,'Plate']],
 E2:[[728,530,2.83,'Orange'],[703,416,2.83,'Plate'],[891,348,23.55,'Bowl']],
 VS1:[[740,524,3.04,'Orange'],[880,430,12.88,'Cup'],[772,610,18.72,'Tray']],
 VS2:[[744,524,2.83,'Orange'],[904,356,78.63,'Bowl'],[720,420,2.83,'Plate']],
 VS3:[[897,354,2.98,'Bowl'],[720,420,12.32,'Plate'],[735,524,28.32,'Orange'],[742,390,28.32,'Bowl']],
 VS4:[[718,524,2.61,'Orange'],[883,348,16.56,'Bowl'],[718,539,26,'Return spot'],[860,433,34.94,'Cup'],[778,612,42.49,'Tray']],
 VS6:[[732,524,2.72,'Orange'],[864,430,15.78,'Cup'],[773,611,24.49,'Tray'],[733,524,42,'Orange'],[703,420,15.78,'Plate']],
 VS5:[[694,162,2.87,'Drawer handle'],[715,193,19.27,'Drawer handle'],[863,428,39.07,'Cup'],[774,604,47.15,'Tray']],
 A1:[[862,412,3,'Cup'],[803,595,19,'Tray']],
 A2:[[730,520,3,'Orange'],[895,347,40,'Bowl']],
 A5:[[733,513,3,'Orange'],[706,411,3,'Plate']],
 A6:[[730,523,3,'Orange'],[894,343,15,'Bowl'],[866,421,58.25,'Cup'],[792,598,67.54,'Tray']],
 A9:[[731,520,3,'Orange'],[896,340,28,'Bowl'],[711,407,3,'Plate']],
 A10:[[863,420,3,'Cup'],[811,592,18,'Tray']],
 A7:[[731,524,3,'Orange'],[897,345,33.8,'Bowl']],
 A8:[[731,527,3,'Orange'],[903,339,37,'Bowl']],
 apple_bowl:[[741,528,3,'Apple'],[920,352,19.7,'Bowl']],
 orange_bowl:[[745,534,3,'Orange'],[923,352,44.16,'Bowl']],
 orange_plate:[[742,520,3,'Orange'],[720,418,3,'Plate']],
 bowl_plate:[[938,354,3,'Bowl'],[741,404,12.97,'Plate']],
 cup_tray:[[910,418,3,'Cup'],[825,603,13.52,'Tray']],
 cup_drawer:[[728,153,3,'Drawer handle'],[726,151,26,'Open drawer'],[886,418,3,'Cup']]
};
