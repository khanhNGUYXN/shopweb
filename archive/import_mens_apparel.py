#!/usr/bin/env python3
"""
Import men's apparel from the Myntra-style styles.csv into shop_app_demo.

- Uses products.source_id to remember the source dataset ID and avoid duplicates.
- Creates categories automatically from CSV subCategory values.
- Imports only gender=Men and masterCategory=Apparel by default.
- The CSV has no description, price, or image URL. Price defaults to 0.00.
- Optional image files are expected to be named <source_id>.jpg/.jpeg/.png/.webp.
"""

import argparse
import csv
import shutil
import sys
from datetime import datetime
from pathlib import Path

import mysql.connector
from mysql.connector import Error


def parse_args():
    parser = argparse.ArgumentParser(description="Import men's apparel CSV into MySQL/MariaDB.")
    parser.add_argument("--csv", required=True, help="Path to styles.csv")
    parser.add_argument("--limit", type=int, default=1000, help="Maximum new products to insert (default: 1000)")
    parser.add_argument("--price", type=float, default=0.0, help="Default price because CSV has no price (default: 0)")
    parser.add_argument("--stock", type=int, default=0, help="Initial stock_quantity (default: 0)")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=3306)
    parser.add_argument("--database", default="shop_app_demo")
    parser.add_argument("--user", default="root")
    parser.add_argument("--password", default="", help="MySQL password")
    parser.add_argument("--gender", default="Men", help="Gender filter (default: Men)")
    parser.add_argument("--master-category", default="Apparel",
                        help="masterCategory filter (default: Apparel); use '*' for all men's categories")
    parser.add_argument("--images-dir", help="Optional folder containing image files named <source_id>.<ext>")
    parser.add_argument("--copy-images-to", help="Optional destination folder to copy matched images into")
    parser.add_argument("--image-url-prefix", default="/images/products",
                        help="URL/path prefix stored in products.thumbnail when copying images")
    parser.add_argument("--dry-run", action="store_true", help="Only count eligible rows; do not change the database")
    return parser.parse_args()


def read_csv_rows(csv_path):
    """Read rows while repairing unquoted commas in the final productDisplayName column."""
    with open(csv_path, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        header = next(reader, None)
        expected = ["id", "gender", "masterCategory", "subCategory", "articleType",
                    "baseColour", "season", "year", "usage", "productDisplayName"]
        if not header or header[:10] != expected:
            raise ValueError(
                "CSV header không đúng định dạng mong đợi. "
                f"Header nhận được: {header}"
            )

        malformed_repaired = 0
        malformed_skipped = 0
        for line_no, row in enumerate(reader, start=2):
            if len(row) < 10:
                malformed_skipped += 1
                continue
            if len(row) > 10:
                # The last field is productDisplayName; preserve commas accidentally left unquoted.
                row = row[:9] + [",".join(row[9:])]
                malformed_repaired += 1
            yield line_no, dict(zip(expected, row)), malformed_repaired, malformed_skipped


def find_image(images_dir, source_id):
    if not images_dir:
        return None
    root = Path(images_dir)
    for ext in (".jpg", ".jpeg", ".png", ".webp"):
        candidate = root / f"{source_id}{ext}"
        if candidate.is_file():
            return candidate
    return None


def main():
    args = parse_args()
    if args.limit < 1:
        print("--limit phải lớn hơn 0", file=sys.stderr)
        return 2

    csv_path = Path(args.csv)
    if not csv_path.is_file():
        print(f"Không tìm thấy CSV: {csv_path}", file=sys.stderr)
        return 2

    rows = []
    repaired = skipped = 0
    for line_no, row, repaired_count, skipped_count in read_csv_rows(csv_path):
        repaired, skipped = repaired_count, skipped_count
        if row["gender"].strip().lower() != args.gender.lower():
            continue
        if args.master_category != "*" and row["masterCategory"].strip().lower() != args.master_category.lower():
            continue
        if not row["id"].strip() or not row["productDisplayName"].strip():
            continue
        rows.append(row)

    print(f"CSV hợp lệ sau lọc: {len(rows):,} sản phẩm")
    print(f"Dòng có dấu phẩy được sửa: {repaired}; dòng thiếu cột bị bỏ: {skipped}")
    if args.dry_run:
        print(f"DRY RUN: sẽ xét tối đa {min(args.limit, len(rows)):,} sản phẩm; chưa ghi database.")
        return 0

    conn = None
    inserted = duplicates = 0
    category_cache = {}
    image_copied = 0

    try:
        conn = mysql.connector.connect(
            host=args.host, port=args.port, database=args.database,
            user=args.user, password=args.password
        )
        conn.autocommit = False
        cur = conn.cursor()

        # Add a nullable unique source ID. Existing application product IDs remain unchanged.
        cur.execute("SHOW COLUMNS FROM products LIKE 'source_id'")
        if not cur.fetchone():
            cur.execute("""
                ALTER TABLE products
                ADD COLUMN source_id BIGINT NULL,
                ADD UNIQUE KEY uk_products_source_id (source_id)
            """)
            conn.commit()
            print("Đã thêm products.source_id (cột nullable, unique).")

        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")
        considered = 0

        for row in rows:
            if inserted >= args.limit:
                break

            source_id = int(row["id"])
            cur.execute("SELECT id FROM products WHERE source_id = %s", (source_id,))
            if cur.fetchone():
                duplicates += 1
                continue

            category_name = row["subCategory"].strip() or row["masterCategory"].strip()
            if category_name not in category_cache:
                cur.execute("SELECT id FROM categories WHERE LOWER(name) = LOWER(%s) LIMIT 1",
                            (category_name,))
                result = cur.fetchone()
                if result:
                    category_cache[category_name] = result[0]
                else:
                    cur.execute(
                        "INSERT INTO categories (created_at, name, updated_at) VALUES (%s, %s, %s)",
                        (now, category_name[:50], now)
                    )
                    category_cache[category_name] = cur.lastrowid

            thumbnail = None
            image_file = find_image(args.images_dir, source_id)
            if image_file and args.copy_images_to:
                destination_dir = Path(args.copy_images_to)
                destination_dir.mkdir(parents=True, exist_ok=True)
                destination = destination_dir / image_file.name
                if image_file.resolve() != destination.resolve():
                    shutil.copy2(image_file, destination)
                thumbnail = f"{args.image_url_prefix.rstrip('/')}/{image_file.name}"
                image_copied += 1

            # CSV has no description. Keep it NULL rather than inventing product copy.
            cur.execute("""
                INSERT INTO products
                    (created_at, description, name, price, stock_quantity,
                     thumbnail, updated_at, category_id, source_id)
                VALUES (%s, NULL, %s, %s, %s, %s, %s, %s, %s)
            """, (
                now,
                row["productDisplayName"].strip()[:255],
                args.price,
                args.stock,
                thumbnail,
                now,
                category_cache[category_name],
                source_id
            ))
            inserted += 1

            if inserted % 100 == 0:
                conn.commit()
                print(f"Đã thêm {inserted:,} sản phẩm...")

        conn.commit()
        print("\nHoàn tất!")
        print(f"Đã thêm mới: {inserted:,}")
        print(f"Bỏ qua do source_id đã tồn tại: {duplicates:,}")
        print(f"Ảnh đã copy và gán thumbnail: {image_copied:,}")
        print(f"Category đã tìm/tạo trong lượt import: {len(category_cache):,}")
        print(f"Giá mặc định: {args.price:.2f}; tồn kho mặc định: {args.stock}")
        if not args.images_dir:
            print("Chưa gán ảnh: CSV không chứa ảnh. Hãy cung cấp --images-dir nếu đã giải nén archive ảnh.")
        return 0

    except Error as exc:
        if conn:
            conn.rollback()
        print(f"Lỗi MySQL: {exc}", file=sys.stderr)
        return 1
    except Exception as exc:
        if conn:
            conn.rollback()
        print(f"Lỗi import: {exc}", file=sys.stderr)
        return 1
    finally:
        if conn and conn.is_connected():
            conn.close()


if __name__ == "__main__":
    raise SystemExit(main())
