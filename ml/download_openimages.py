"""
Download child/adult images from Open Images V7 and export them in YOLO format.
    Boy, Girl  -> child
    Man, Woman -> adult
Usage:  python ml/download_openimages.py --max-samples 300
Output: ml/data/openimages/  (git-ignored)
NOTE: "Boy"/"Girl" includes older kids and teens. Delete anyone clearly older than ~5 afterwards.
"""
import argparse

import fiftyone as fo
import fiftyone.zoo as foz
from fiftyone import ViewField as F

CLASS_MAP = {"Boy": "child", "Girl": "child", "Man": "adult", "Woman": "adult"}
CLASSES = ["child", "adult"]  # 0 = child, 1 = adult


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--max-samples", type=int, default=300)
    parser.add_argument("--out", default="ml/data/openimages")
    args = parser.parse_args()

    for oi_split, our_split in [("train", "train"), ("validation", "val")]:
        n = args.max_samples if our_split == "train" else max(args.max_samples // 4, 50)
        print(f"\nDownloading {n} images from Open Images '{oi_split}'...")
        ds = foz.load_zoo_dataset(
            "open-images-v7",
            split=oi_split,
            label_types=["detections"],
            classes=list(CLASS_MAP),
            max_samples=n,
            shuffle=True,
            seed=42,
            dataset_name=f"oi-child-adult-{oi_split}",
        )
        view = ds.filter_labels("ground_truth", F("label").is_in(list(CLASS_MAP)))
        view = view.map_labels("ground_truth", CLASS_MAP)
        view.export(
            export_dir=args.out,
            dataset_type=fo.types.YOLOv5Dataset,
            label_field="ground_truth",
            split=our_split,
            classes=CLASSES,
        )

    print(f"\nDone. Dataset written to {args.out}")


if __name__ == "__main__":
    main()