from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3
import uvicorn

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
    
    c.execute('''
        CREATE TABLE IF NOT EXISTS user_votes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT,
            item_id INTEGER,
            vote TEXT,
            decision_time_ms INTEGER DEFAULT 0,
            UNIQUE(session_id, item_id)
        )
    ''')
    
    try:
        c.execute('ALTER TABLE user_votes ADD COLUMN decision_time_ms INTEGER DEFAULT 0')
    except sqlite3.OperationalError:
        pass
    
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
    vote: str # "yes", "no", or "undo"
    session_id: str
    decision_time_ms: int = 0

@app.get("/items")
def get_items(session_id: str = None):
    conn = get_db()
    c = conn.cursor()
    if session_id:
        c.execute('''
            SELECT id, title, subtitle, image_url, yes_votes, no_votes 
            FROM items 
            WHERE id NOT IN (SELECT item_id FROM user_votes WHERE session_id = ?)
        ''', (session_id,))
    else:
        c.execute('SELECT id, title, subtitle, image_url, yes_votes, no_votes FROM items')
    rows = c.fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.post("/vote")
def cast_vote(req: VoteRequest):
    if req.vote not in ["yes", "no", "undo"]:
        raise HTTPException(status_code=400, detail="Invalid vote")
        
    conn = get_db()
    c = conn.cursor()
    
    c.execute('SELECT vote FROM user_votes WHERE session_id = ? AND item_id = ?', (req.session_id, req.id))
    prev = c.fetchone()
    
    if req.vote == "undo":
        if prev:
            prev_vote = prev["vote"]
            col = "yes_votes" if prev_vote == "yes" else "no_votes"
            c.execute(f'UPDATE items SET {col} = {col} - 1 WHERE id = ?', (req.id,))
            c.execute('DELETE FROM user_votes WHERE session_id = ? AND item_id = ?', (req.session_id, req.id))
    else:
        if prev:
            prev_vote = prev["vote"]
            if prev_vote != req.vote:
                old_col = "yes_votes" if prev_vote == "yes" else "no_votes"
                new_col = "yes_votes" if req.vote == "yes" else "no_votes"
                c.execute(f'UPDATE items SET {old_col} = {old_col} - 1, {new_col} = {new_col} + 1 WHERE id = ?', (req.id,))
                c.execute('UPDATE user_votes SET vote = ?, decision_time_ms = ? WHERE session_id = ? AND item_id = ?', (req.vote, req.decision_time_ms, req.session_id, req.id))
        else:
            new_col = "yes_votes" if req.vote == "yes" else "no_votes"
            c.execute(f'UPDATE items SET {new_col} = {new_col} + 1 WHERE id = ?', (req.id,))
            c.execute('INSERT INTO user_votes (session_id, item_id, vote, decision_time_ms) VALUES (?, ?, ?, ?)', (req.session_id, req.id, req.vote, req.decision_time_ms))
            
    conn.commit()
    
    c.execute('SELECT yes_votes, no_votes FROM items WHERE id = ?', (req.id,))
    row = c.fetchone()
    conn.close()
    
    if not row:
        raise HTTPException(status_code=404, detail="Item not found")
        
    return {"status": "success", "yes_votes": row["yes_votes"], "no_votes": row["no_votes"]}
    
@app.get("/matches")
def get_matches(session_id: str):
    conn = get_db()
    c = conn.cursor()
    c.execute('''
        SELECT i.id, i.title, i.subtitle, i.image_url, i.yes_votes, i.no_votes
        FROM items i
        JOIN user_votes v ON i.id = v.item_id
        WHERE v.session_id = ? AND v.vote = 'yes' AND i.yes_votes > i.no_votes
    ''', (session_id,))
    rows = c.fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.get("/results")
def get_results():
    conn = get_db()
    c = conn.cursor()
    c.execute('SELECT id, title, image_url, yes_votes, no_votes FROM items ORDER BY yes_votes DESC')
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

@app.get("/analytics")
def get_analytics():
    conn = get_db()
    c = conn.cursor()
    c.execute('SELECT COUNT(*) FROM user_votes')
    total_swipes = c.fetchone()[0]
    
    c.execute('SELECT COUNT(DISTINCT session_id) FROM user_votes')
    total_sessions = c.fetchone()[0]
    
    c.execute('SELECT AVG(decision_time_ms) FROM user_votes WHERE decision_time_ms > 0')
    row = c.fetchone()
    avg_decision_time = row[0] if row[0] is not None else 0
    
    conn.close()
    return {
        "total_swipes": total_swipes,
        "total_sessions": total_sessions,
        "average_decision_time_ms": avg_decision_time
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
