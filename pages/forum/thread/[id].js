import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';

export default function ThreadPage() {
  const router = useRouter();
  const { id } = router.query;

  const [thread, setThread] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyMessage, setReplyMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [author, setAuthor] = useState({ nickname: '', avatar: '👤' });

  const postsContainerRef = useRef(null);

  useEffect(() => {
    if (id) {
      fetchThreadData();
    }
  }, [id]);

  // Auto-scroll do sekcji odpowiedzi po załadowaniu
  useEffect(() => {
    if (!loading && posts.length > 0 && postsContainerRef.current) {
      // Małe opóźnienie aby DOM się zaktualizował
      setTimeout(() => {
        postsContainerRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }, 300);
    }
  }, [loading, posts.length]);

  const fetchThreadData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/forum/posts?threadId=${id}`);
      const data = await response.json();
      if (data.success) {
        setThread(data.thread);
        setPosts(data.posts);
      }
    } catch (error) {
      console.error('Error fetching thread data:', error);
    } finally {
      setLoading(false);
    }
  };

        const handleSubmitReply = async (e) => {
          e.preventDefault();
          
          if (!replyMessage.trim() || !author.nickname.trim()) {
            alert('Proszę wypełnić wszystkie pola');
            return;
          }
  
          setSubmitting(true);
          try {
            const response = await fetch('/api/forum/posts', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                threadId: id,
                message: replyMessage,
                author: {
                  nickname: author.nickname,
                  avatar: author.avatar
                }
              }),
            });
  
            const data = await response.json();
            
            if (data.success) {
              setReplyMessage('');
              // Dodaj nowy post do listy i odśwież dane
              setPosts(prev => [...prev, data.post]);
              // Odśwież dane wątku
              fetchThreadData();
            } else {
              alert('Błąd podczas dodawania odpowiedzi: ' + data.error);
            }
          } catch (error) {
            console.error('Error submitting reply:', error);
            alert('Wystąpił błąd podczas dodawania odpowiedzi');
          } finally {
            setSubmitting(false);
          }
        };
  
        const handleDeletePost = async (postId) => {
          if (!window.confirm('Czy na pewno chcesz usunąć ten post? Tej operacji nie można cofnąć.')) {
            return;
          }

          try {
            const response = await fetch(`/api/forum/posts/${postId}`, {
              method: 'DELETE',
            });

            const data = await response.json();

            if (response.ok && data.success) {
              // Remove the post from the local state for immediate UI update
              setPosts(prevPosts => prevPosts.filter(p => p.id !== postId));
              // Refresh thread data to update reply count
              fetchThreadData();
              alert('Post został usunięty.');
            } else {
              throw new Error(data.error || 'Nie udało się usunąć posta.');
            }
          } catch (error) {
            console.error('Error deleting post:', error);
            alert(`Błąd: ${error.message}`);
          }
        };

        const handleDeleteThread = async () => {
          if (!window.confirm('Czy na pewno chcesz usunąć cały wątek? Tej operacji nie można cofnąć. Zostaną usunięte wszystkie odpowiedzi.')) {
            return;
          }

          try {
            const response = await fetch(`/api/forum/threads?threadId=${id}`, {
              method: 'DELETE',
            });

            const data = await response.json();

            if (response.ok && data.success) {
              alert('Wątek został usunięty.');
              router.push('/forum');
            } else {
              throw new Error(data.error || 'Nie udało się usunąć wątku.');
            }
          } catch (error) {
            console.error('Error deleting thread:', error);
            alert(`Błąd: ${error.message}`);
          }
        };
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'przed chwilą';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} min temu`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} godz. temu`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)} dni temu`;
    
    return date.toLocaleDateString('pl-PL', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="loading-page">
        <div className="loading">Ładowanie wątku...</div>
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="error-page">
        <h1>Wątek nie znaleziony</h1>
        <p>Przepraszamy, ale ten wątek nie istnieje lub został usunięty.</p>
        <Link href="/forum" className="btn btn-primary">
          Powrót do forum
        </Link>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{thread.title} | Forum Kupmax</title>
        <meta name="description" content={thread.message.substring(0, 160)} />
      </Head>

      <div className="thread-page">
        {/* Nagłówek */}
        <div className="thread-header">
          <div className="breadcrumb">
            <Link href="/forum">Forum</Link>
            <span> / </span>
            <span>{thread.title}</span>
          </div>
          
          <div className="thread-title-section">
            <div className="title-row">
              <h1 className="thread-title">{thread.title}</h1>
              {author.nickname === thread.author.nickname && (
                <button
                  onClick={handleDeleteThread}
                  className="delete-thread-btn"
                  title="Usuń wątek"
                >
                  🗑️ Usuń wątek
                </button>
              )}
            </div>
            <div className="thread-meta">
              <span className="author">
                <span className="avatar">{thread.author.avatar}</span>
                {thread.author.nickname}
              </span>
              <span className="date">{formatDate(thread.date)}</span>
              <span className="views">{thread.views} wyświetleń</span>
              <span className="replies">{thread.replyCount} odpowiedzi</span>
            </div>
          </div>
        </div>

        {/* Pierwszy post (początek wątku) */}
        <div className="original-post">
          <div className="post-header">
            <div className="post-author">
              <span className="avatar">{thread.author.avatar}</span>
              <div className="author-info">
                <span className="name">{thread.author.nickname}</span>
                <span className="role">Autor wątku</span>
              </div>
            </div>
            <div className="post-date">{formatDate(thread.date)}</div>
          </div>
          <div className="post-content">
            {thread.message}
          </div>
        </div>

        {/* Lista odpowiedzi */}
        {posts.length > 0 && (
          <div className="replies-section" ref={postsContainerRef}>
            <h2 className="section-title">
              Odpowiedzi ({posts.length})
            </h2>
            <div className="posts-list">
              {posts.map(post => (
                <div key={post.id} className="post-item">
                  <div className="post-header">
                    <div className="post-author">
                      <span className="avatar">{post.author.avatar}</span>
                      <div className="author-info">
                        <span className="name">{post.author.nickname}</span>
                        <span className="role">Użytkownik</span>
                      </div>
                    </div>
                    <div className="post-actions">
                      <div className="post-date">{formatDate(post.date)}</div>
                      <button onClick={() => handleDeletePost(post.id)} className="btn-delete">
                        Usuń
                      </button>
                    </div>
                  </div>
                  <div className="post-content">
                    {post.message}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Formularz odpowiedzi */}
        <div className="reply-form-section">
          <h2 className="section-title">Dodaj odpowiedź</h2>
          <form onSubmit={handleSubmitReply} className="reply-form">
            <div className="form-group">
              <label htmlFor="nickname">Twój nick *</label>
              <input
                type="text"
                id="nickname"
                value={author.nickname}
                onChange={(e) => setAuthor(prev => ({ ...prev, nickname: e.target.value }))}
                placeholder="Wprowadź swój nick"
                maxLength={40}
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="avatar">Wybierz awatar</label>
              <select
                id="avatar"
                value={author.avatar}
                onChange={(e) => setAuthor(prev => ({ ...prev, avatar: e.target.value }))}
              >
                <option value="👤">👤 Standard</option>
                <option value="😊">😊 Uśmiech</option>
                <option value="🤖">🤖 Robot</option>
                <option value="🎮">🎮 Gracz</option>
                <option value="📱">📱 Tech</option>
                <option value="🎨">🎨 Artysta</option>
                <option value="🚀">🚀 Kosmos</option>
                <option value="🎵">🎵 Muzyka</option>
              </select>
            </div>
            
            <div className="form-group">
              <label htmlFor="message">Twoja odpowiedź *</label>
              <textarea
                id="message"
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Napisz swoją odpowiedź..."
                rows={6}
                maxLength={5000}
                required
              />
              <div className="char-count">
                {replyMessage.length}/5000 znaków
              </div>
            </div>
            
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Wysyłanie...' : 'Dodaj odpowiedź'}
            </button>
          </form>
        </div>
      </div>

      <style jsx>{`
        .loading-page, .error-page {
          max-width: 1200px;
          margin: 0 auto;
          padding: 4rem 1rem;
          text-align: center;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        }

        .thread-page {
          max-width: 1000px;
          margin: 0 auto;
          padding: 2rem 1rem;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        }

        .thread-header {
          margin-bottom: 2rem;
          padding-bottom: 1rem;
          border-bottom: 1px solid #dee2e6;
        }

        .breadcrumb {
          font-size: 0.9rem;
          color: #6c757d;
          margin-bottom: 1rem;
        }

        .breadcrumb a {
          color: #007bff;
          text-decoration: none;
        }

        .breadcrumb a:hover {
          text-decoration: underline;
        }

        .thread-title-section {
          text-align: center;
        }

        .title-row {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          margin-bottom: 1rem;
        }

        .thread-title {
          font-size: 2.2rem;
          color: #212529;
          margin: 0;
          line-height: 1.2;
          font-weight: 700;
        }

        .delete-thread-btn {
          background: #dc3545;
          color: white;
          border: none;
          padding: 0.5rem 1rem;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.9rem;
          font-weight: 600;
          transition: background 0.2s;
        }

        .delete-thread-btn:hover {
          background: #c82333;
        }

        .thread-meta {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 1.5rem;
          flex-wrap: wrap;
          font-size: 0.9rem;
          color: #6c757d;
        }

        .author {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .avatar {
          font-size: 1.2rem;
        }

        .original-post, .post-item {
          background: white;
          border-radius: 12px;
          padding: 2rem;
          margin-bottom: 2rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.07);
        }

        .post-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
          padding-bottom: 1rem;
          border-bottom: 1px solid #f0f0f0;
        }

        .post-author {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .author-info {
          display: flex;
          flex-direction: column;
        }

        .name {
          font-weight: 600;
          color: #212529;
        }

        .role {
          font-size: 0.8rem;
          color: #6c757d;
        }

        .post-date {
          color: #6c757d;
          font-size: 0.9rem;
        }

        .post-actions {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .btn-delete {
          background: #fbe9e7;
          color: #c62828;
          border: 1px solid #ffccbc;
          padding: 0.25rem 0.75rem;
          border-radius: 6px;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .btn-delete:hover {
          background: #ffccbc;
          color: #c62828;
        }

        .post-content {
          line-height: 1.7;
          color: #343a40;
          white-space: pre-wrap;
        }

        .section-title {
          font-size: 1.5rem;
          color: #212529;
          margin-bottom: 1.5rem;
          font-weight: 600;
        }

        .replies-section {
          margin-bottom: 3rem;
        }

        .posts-list {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .reply-form-section {
          background: white;
          border-radius: 12px;
          padding: 2rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.07);
        }

        .reply-form {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .form-group {
          display: flex;
          flex-direction: column;
        }

        label {
          font-weight: 600;
          margin-bottom: 0.5rem;
          color: #343a40;
        }

        input, select, textarea {
          padding: 0.75rem;
          border: 1px solid #ced4da;
          border-radius: 8px;
          font-size: 1rem;
          transition: border-color 0.2s ease;
          font-family: inherit;
        }

        input:focus, select:focus, textarea:focus {
          outline: none;
          border-color: #007bff;
        }

        textarea {
          resize: vertical;
          min-height: 120px;
        }

        .char-count {
          text-align: right;
          font-size: 0.8rem;
          color: #6c757d;
          margin-top: 0.25rem;
        }

        .btn {
          padding: 0.75rem 2rem;
          border: none;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          align-self: flex-start;
        }

        .btn-primary {
          background-color: #007bff;
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          background-color: #0056b3;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 123, 255, 0.3);
        }

        .btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        @media (max-width: 768px) {
          .thread-title {
            font-size: 1.8rem;
          }
          
          .thread-meta {
            flex-direction: column;
            gap: 0.5rem;
          }
          
          .post-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 1rem;
          }
          
          .original-post, .post-item, .reply-form-section {
            padding: 1.5rem;
          }
        }
      `}</style>
    </>
  );
}
