from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3
import os

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_FILE = "votes.db"

def init_db():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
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
    
    # Check if empty
    c.execute('SELECT COUNT(*) FROM items')
    if c.fetchone()[0] == 0:
        # insert 100 items
        items = []
        for i in range(1, 101):
            items.append((
                f"Masterpiece #{i}",
                "Generated Abstract Art",
                f"https://picsum.photos/seed/art{i}/400/600"
            ))
        c.executemany('INSERT INTO items (title, subtitle, image_url) VALUES (?, ?, ?)', items)
        
    conn.commit()
    conn.close()

init_db()

def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

class VoteRequest(BaseModel):
    id: int
    vote: str # "yes" or "no"

@app.get("/items")
def get_items():
    conn = get_db()
    c = conn.cursor()
    c.execute('SELECT id, title, subtitle, image_url, yes_votes, no_votes FROM items')
    rows = c.fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.post("/vote")
def cast_vote(req: VoteRequest):
    if req.vote not in ["yes", "no"]:
        raise HTTPException(status_code=400, detail="Invalid vote")
        
    conn = get_db()
    c = conn.cursor()
    
    column = "yes_votes" if req.vote == "yes" else "no_votes"
    c.execute(f'UPDATE items SET {column} = {column} + 1 WHERE id = ?', (req.id,))
    conn.commit()
    
    # Return updated item info
    c.execute('SELECT yes_votes, no_votes FROM items WHERE id = ?', (req.id,))
    row = c.fetchone()
    conn.close()
    
    if not row:
        raise HTTPException(status_code=404, detail="Item not found")
        
    return {"status": "success", "yes_votes": row["yes_votes"], "no_votes": row["no_votes"]}
    
@app.get("/results")
def get_results():
    conn = get_db()
    c = conn.cursor()
    c.execute('SELECT id, title, yes_votes, no_votes FROM items ORDER BY yes_votes DESC')
    rows = c.fetchall()
    
    total_yes = sum(r["yes_votes"] for r in rows)
    total_no = sum(r["no_votes"] for r in rows)
    
    conn.close()
    return {
        "items": [dict(r) for r in rows],
        "aggregate": {
            "yes": total_yes,
            "no": total_no
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
