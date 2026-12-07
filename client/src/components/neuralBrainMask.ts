// Lateral brain silhouette and branching paths in a shared drawing space.
export const maskWidth = 1000;
export const maskHeight = 650;

const cerebrum = "M166 428 C119 430 85 411 77 377 C56 366 46 340 51 311 C29 288 36 250 54 231 C50 196 69 171 100 155 C105 122 132 98 167 95 C185 67 227 54 258 62 C284 38 326 30 365 43 C396 22 443 20 480 39 C520 22 562 31 592 49 C629 36 672 50 702 75 C741 69 773 83 798 112 C833 113 862 135 874 166 C907 176 928 206 927 237 C948 265 944 304 929 329 C919 365 886 390 847 395 C822 421 792 435 751 428 C716 455 674 463 631 452 C596 476 542 486 486 472 C441 481 388 467 355 442 C303 452 268 438 239 418 C214 432 187 433 166 428 Z";
const cerebellum = "M658 409 C691 380 758 369 813 386 C861 401 896 435 887 471 C883 509 844 535 799 537 C759 547 714 530 685 507 C657 485 642 447 658 409 Z";
const stem = "M549 435 C584 414 633 422 670 452 C653 469 649 490 657 517 C666 544 686 569 689 603 C671 615 642 610 630 593 C627 564 610 551 597 530 C580 506 566 484 549 435 Z";

const folds = [
  "M73 301 C101 300 117 273 115 253 S130 219 157 217 S197 204 197 178 S218 137 260 141",
  "M115 146 Q168 159 181 124 T242 91",
  "M99 352 C127 347 153 354 168 329 S168 292 197 283 S234 250 224 223",
  "M153 398 C183 380 203 389 223 371 S221 330 243 315 S285 306 294 276",
  "M238 405 C259 393 278 403 307 394 S339 358 328 337",
  "M281 83 C263 110 282 129 309 120 S347 102 361 119 S365 162 341 177 S313 210 323 231",
  "M385 59 C370 92 395 102 425 94 S459 98 465 125",
  "M423 139 C397 151 401 176 422 184 S455 204 441 233 S388 257 383 286",
  "M301 184 C264 181 241 199 247 225 S274 246 274 261",
  "M478 61 C480 92 518 87 535 105 S537 142 512 154 S489 194 516 203",
  "M535 61 C560 78 573 77 599 72 S643 90 644 109",
  "M581 116 C559 147 584 152 607 149 S648 141 662 166 S649 205 623 216",
  "M699 104 C680 132 700 145 729 143 S778 149 794 171",
  "M739 187 C709 178 688 199 695 222 S736 247 758 231 S797 218 815 248",
  "M832 195 C815 211 843 226 872 220 L902 227",
  "M880 265 C851 245 826 275 835 294 S869 306 904 295",
  "M858 336 C838 365 813 370 786 357 S739 357 735 382 S703 409 675 400",
  "M297 424 C335 408 346 386 363 365 S411 342 453 350 S505 342 549 314 C585 285 633 282 674 291 S723 284 747 258",
  "M353 432 C376 398 415 408 439 416 S482 409 498 390",
  "M480 437 C505 454 529 436 544 416 S581 397 594 404",
  "M529 373 C546 360 576 365 598 349 S626 330 651 338",
  "M590 434 C623 447 651 428 659 407 S671 371 705 376",
  "M690 441 Q755 403 846 439 M681 459 Q759 429 860 463 M697 480 Q785 456 861 483 M721 504 Q786 482 838 507 M755 518 Q795 507 817 518",
  "M601 474 Q619 499 620 523 M629 546 Q646 552 649 583",
];

const pathways = [
  "M125 305 C188 266 237 245 316 260 S425 299 496 268 S607 181 679 218 S798 270 883 265",
  "M185 136 C239 108 280 144 321 176 S418 197 496 268 C534 292 589 317 659 329 S803 315 859 356",
  "M496 268 C521 213 514 166 549 126 S655 113 714 148",
  "M316 260 C304 296 306 343 375 376 S461 375 512 385 S598 430 635 473 S652 557 667 581",
  "M659 329 C715 335 731 391 773 437 S800 475 837 484",
  "M375 376 C417 334 474 333 516 352 S594 382 659 329",
  "M679 218 C727 192 766 184 811 203",
];

export const neuralNodes = [
  [125, 305], [185, 136], [316, 260], [321, 176], [375, 376], [496, 268],
  [549, 126], [512, 385], [635, 473], [659, 329], [679, 218], [714, 148],
  [773, 437], [859, 356], [883, 265],
] as const;

export function createBrainMask() {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 260;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  context.setTransform(canvas.width / maskWidth, 0, 0, canvas.height / maskHeight, 0, 0);
  context.fillStyle = "#000";
  context.fillRect(0, 0, maskWidth, maskHeight);
  // Store the silhouette, cortical folds, and network in separate RGB channels.
  context.globalCompositeOperation = "lighter";
  context.lineCap = "round";
  context.lineJoin = "round";

  const shapes = [new Path2D(stem), new Path2D(cerebellum), new Path2D(cerebrum)];
  const stroke = (path: Path2D, color: string, width: number) => {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke(path);
  };

  shapes.forEach((shape) => {
    stroke(shape, "#110000", 130);
    stroke(shape, "#1a0000", 80);
    stroke(shape, "#270000", 40);
    context.fillStyle = "#a30000";
    context.fill(shape);
    stroke(shape, "#002000", 15);
    stroke(shape, "#005c00", 5);
  });

  folds.forEach((fold) => {
    const path = new Path2D(fold);
    stroke(path, "#002800", 16);
    stroke(path, "#006c00", 5);
  });

  pathways.forEach((pathway) => {
    const path = new Path2D(pathway);
    stroke(path, "#000038", 19);
    stroke(path, "#00009d", 8);
  });

  neuralNodes.forEach(([x, y]) => {
    const glow = context.createRadialGradient(x, y, 0, x, y, 27);
    glow.addColorStop(0, "#0000ff");
    glow.addColorStop(0.28, "#0000aa");
    glow.addColorStop(1, "#000000");
    context.fillStyle = glow;
    context.fillRect(x - 27, y - 27, 54, 54);
  });

  return context.getImageData(0, 0, canvas.width, canvas.height);
}
