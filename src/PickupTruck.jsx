import { useId } from 'react'
import { truck } from './pickup.js'

// The photo stays intact. All outline and wheel coordinates are in its native
// 1600 × 1401 coordinate system so the artwork scales with the vehicle.
const silhouette = `
  M 108 1048 L 109 1022 L 113 1016 L 111 982 L 116 923 Q 117 911 124 903
  L 130 883 L 121 880 Q 121 867 132 843 L 139 842 L 140 851
  Q 160 757 183 690 Q 201 650 278 636 L 265 628 L 266 620
  Q 290 613 321 616 L 335 629 Q 398 624 486 625
  Q 517 644 521 677 L 529 923 L 532 924 L 532 932 L 529 936
  L 532 944 L 531 959 L 542 979 L 544 985 L 552 988 L 552 978
  L 544 977 L 542 907 L 534 883 L 532 863 L 535 863 L 535 850
  L 532 847 L 532 842 L 535 842 L 534 662 L 530 661 L 530 624
  L 537 624 Q 540 606 548 606 L 572 606 L 572 621 L 1073 621
  L 1129 590 Q 1135 588 1140 590 L 1173 591 L 1204 608 L 1221 608
  Q 1237 609 1244 615 L 1311 615 L 1349 652 L 1352 627 L 1368 627
  L 1372 649 L 1378 650 L 1378 675 L 1372 675 Q 1415 714 1437 744
  L 1450 738 Q 1460 736 1462 748 L 1450 765 Q 1493 845 1494 955
  L 1503 955 L 1510 963 L 1510 1017 L 1494 1017 L 1495 1089 L 1543 1097
  L 1543 1104 L 1490 1108 L 1461 1105 L 1460 1097 L 1440 1092
  L 1423 1101 L 1412 1103 L 1412 1107 L 1340 1107 L 1272 1090
  L 1247 1064 L 1250 1155 L 1229 1148 L 1224 1091 L 1220 1092
  Q 1221 1161 1160 1180 Q 1090 1196 1040 1172 Q 1007 1159 990 1125
  L 988 1139 L 542 1141 L 540 1126 L 537 1126 L 537 1167 L 528 1167
  L 526 1139 L 515 1139 Q 497 1164 483 1165 Q 463 1190 407 1190
  Q 329 1190 305 1123 L 284 1122 L 284 1133 Q 150 1129 116 1112
  L 109 1101 L 111 1080 Z
  M 128 870 L 133 847 L 139 848 L 135 866 Z
  M 1449 747 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0
`

export default function PickupTruck({ className, rolling = false }) {
  const id = useId()
  const photo = '#' + id + '-photo'
  return (
    <svg
      className={className}
      viewBox={`106 584 ${truck.width} ${truck.height}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <image id={id + '-photo'} href="assets/go-scrap-ev.jpg" width="1600" height="1401" />
        <clipPath id={id + '-body'}>
          <path d={silhouette} clipRule="evenodd" />
          <path d="M447 626L477 584L450 626Z" />
        </clipPath>
        <clipPath id={id + '-wheel'}>
          <circle r="83" />
        </clipPath>
      </defs>
      <use href={photo} clipPath={`url(#${id}-body)`} />
      <g fill="none" stroke="#165b36" strokeWidth="5">
        <path d="M548 612 Q558 594 610 611 Q616 614 632 614 H1044 C1070 614 1078 594 1110 603" />
        <path d="M1484 858 Q1505 855 1507 867 L1512 919 Q1512 930 1492 930" />
      </g>
      {rolling &&
        [
          [400, 1106],
          [1118, 1103],
        ].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <g className="tyre" clipPath={`url(#${id}-wheel)`}>
              <use href={photo} x={-x} y={-y} />
            </g>
          </g>
        ))}
    </svg>
  )
}
