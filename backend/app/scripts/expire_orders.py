from app.db.session import SessionLocal
from app.services.maintenance import expire_stale_orders


def main() -> None:
    with SessionLocal() as db:
        count = expire_stale_orders(db)
    print(f"Expired {count} unpaid order(s).")


if __name__ == "__main__":
    main()