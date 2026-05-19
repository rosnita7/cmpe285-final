import sqlite3
import argparse
import sys

DB_FILE = "votes.db"

def main():
    parser = argparse.ArgumentParser(description="Add a new item to the database without code changes")
    parser.add_argument("--title", required=True, help="Title of the item")
    parser.add_argument("--subtitle", required=True, help="Subtitle or description")
    parser.add_argument("--image", required=True, help="URL of the image")
    
    args = parser.parse_args()
    
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    # Ensure table exists if DB is completely fresh
    c.execute('''
        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            subtitle TEXT,
            image_url TEXT,
            yes_votes INTEGER DEFAULT 0,
            no_votes INTEGER DEFAULT 0
        )
    ''')
    
    c.execute('INSERT INTO items (title, subtitle, image_url) VALUES (?, ?, ?)', 
              (args.title, args.subtitle, args.image))
    conn.commit()
    conn.close()
    
    print(f"Successfully added '{args.title}' to the database.")

if __name__ == "__main__":
    main()
