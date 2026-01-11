import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';

export default function NewThreadPage() {
  const router = useRouter();
  
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    categoryId: '',
    title: '',
    message: '',
    author: { nickname: '', avatar: '👤' }
  });
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/forum/categories');
      const data = await response.json();
      if (data.success) {
        setCategories(data.categories);
        // Ustaw pierwszą kategorię jako domyślną
        if (data.categories.length > 0) {
          setFormData(prev => ({ ...prev, categoryId: data.categories[0].id }));
        }
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Usuń błąd dla tego pola
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleAuthorChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      author: {
        ...prev.author,
        [name]: value
      }
    }));
    // Usuń błąd dla tego pola
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.categoryId.trim()) {
      newErrors.categoryId = 'Wybierz kategorię';
    }
    if (!formData.title.trim()) {
      newErrors.title = 'Tytuł jest wymagany';
    } else if (formData.title.length > 100) {
      newErrors.title = 'Tytuł może mieć maksymalnie 100 znaków';
    }
    if (!formData.message.trim()) {
      newErrors.message = 'Treść wątku jest wymagana';
    } else if (formData.message.length > 5000) {
      newErrors.message = 'Treść może mieć maksymalnie 5000 znaków';
    }
    if (!formData.author.nickname.trim()) {
      newErrors.nickname = 'Nick jest wymagany';
    } else if (formData.author.nickname.length > 40) {
      newErrors.nickname = 'Nick może mieć maksymalnie 40 znaków';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/forum/threads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          categoryId: formData.categoryId,
          title: formData.title,
          message: formData.message,
          author: formData.author
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        // Przekieruj do nowo utworzonego wątku
        router.push(`/forum/thread/${data.thread.id}`);
      } else {
        alert('Błąd podczas tworzenia wątku: ' + data.error);
      }
    } catch (error) {
      console.error('Error creating thread:', error);
      alert('Wystąpił błąd podczas tworzenia wątku');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Head>
        <title>Nowy wątek | Forum Kupmax</title>
        <meta name="description" content="Utwórz nowy wątek na forum Kupmax" />
      </Head>

      <div className="new-thread-page">
        {/* Nagłówek */}
        <div className="page-header">
          <div className="breadcrumb">
            <Link href="/forum">Forum</Link>
            <span> / </span>
            <span>Nowy wątek</span>
          </div>
          
          <h1 className="page-title">Utwórz nowy wątek</h1>
          <p className="page-subtitle">Podziel się swoimi przemyśleniami z innymi użytkownikami</p>
        </div>

        {/* Formularz */}
        <div className="form-container">
          <form onSubmit={handleSubmit} className="thread-form">
            {/* Kategoria */}
            <div className="form-group">
              <label htmlFor="categoryId" className="form-label">
                Kategoria *
              </label>
              <select
                id="categoryId"
                name="categoryId"
                value={formData.categoryId}
                onChange={handleInputChange}
                className={`form-select ${errors.categoryId ? 'error' : ''}`}
              >
                <option value="">Wybierz kategorię</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.icon} {category.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <div className="error-message">{errors.categoryId}</div>
              )}
            </div>

            {/* Tytuł */}
            <div className="form-group">
              <label htmlFor="title" className="form-label">
                Tytuł wątku *
              </label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="Wprowadź tytuł wątku..."
                className={`form-input ${errors.title ? 'error' : ''}`}
                maxLength={100}
              />
              <div className="char-count">
                {formData.title.length}/100 znaków
              </div>
              {errors.title && (
                <div className="error-message">{errors.title}</div>
              )}
            </div>

            {/* Informacje o autorze */}
            <div className="author-section">
              <h3 className="section-title">Informacje o autorze</h3>
              <div className="author-fields">
                <div className="form-group">
                  <label htmlFor="nickname" className="form-label">
                    Twój nick *
                  </label>
                  <input
                    type="text"
                    id="nickname"
                    name="nickname"
                    value={formData.author.nickname}
                    onChange={handleAuthorChange}
                    placeholder="Wprowadź swój nick"
                    className={`form-input ${errors.nickname ? 'error' : ''}`}
                    maxLength={40}
                  />
                  <div className="char-count">
                    {formData.author.nickname.length}/40 znaków
                  </div>
                  {errors.nickname && (
                    <div className="error-message">{errors.nickname}</div>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="avatar" className="form-label">
                    Wybierz awatar
                  </label>
                  <select
                    id="avatar"
                    name="avatar"
                    value={formData.author.avatar}
                    onChange={handleAuthorChange}
                    className="form-select"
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
              </div>
            </div>

            {/* Treść wątku */}
            <div className="form-group">
              <label htmlFor="message" className="form-label">
                Treść wątku *
              </label>
              <textarea
                id="message"
                name="message"
                value={formData.message}
                onChange={handleInputChange}
                placeholder="Napisz treść swojego wątku..."
                rows={10}
                className={`form-textarea ${errors.message ? 'error' : ''}`}
                maxLength={5000}
              />
              <div className="char-count">
                {formData.message.length}/5000 znaków
              </div>
              {errors.message && (
                <div className="error-message">{errors.message}</div>
              )}
            </div>

            {/* Przyciski */}
            <div className="form-actions">
              <Link href="/forum" className="btn btn-secondary">
                Anuluj
              </Link>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? 'Tworzenie...' : 'Utwórz wątek'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <style jsx>{`
        .new-thread-page {
          max-width: 800px;
          margin: 0 auto;
          padding: 2rem 1rem;
        }

        .page-header {
          margin-bottom: 3rem;
          text-align: center;
        }

        .breadcrumb {
          font-size: 0.9rem;
          color: #666;
          margin-bottom: 1rem;
        }

        .breadcrumb a {
          color: #667eea;
          text-decoration: none;
        }

        .breadcrumb a:hover {
          text-decoration: underline;
        }

        .page-title {
          font-size: 2.5rem;
          color: #333;
          margin-bottom: 0.5rem;
        }

        .page-subtitle {
          font-size: 1.1rem;
          color: #666;
        }

        .form-container {
          background: white;
          border-radius: 12px;
          padding: 2rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .thread-form {
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }

        .form-group {
          display: flex;
          flex-direction: column;
        }

        .form-label {
          font-weight: 600;
          margin-bottom: 0.5rem;
          color: #333;
        }

        .form-input, .form-select, .form-textarea {
          padding: 0.75rem;
          border: 1px solid #ddd;
          border-radius: 8px;
          font-size: 1rem;
          transition: all 0.3s ease;
        }

        .form-input:focus, .form-select:focus, .form-textarea:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .form-input.error, .form-select.error, .form-textarea.error {
          border-color: #e74c3c;
        }

        .form-textarea {
          resize: vertical;
          min-height: 200px;
          font-family: inherit;
          line-height: 1.5;
        }

        .char-count {
          text-align: right;
          font-size: 0.8rem;
          color: #888;
          margin-top: 0.25rem;
        }

        .error-message {
          color: #e74c3c;
          font-size: 0.9rem;
          margin-top: 0.25rem;
        }

        .author-section {
          background: #f8f9ff;
          border-radius: 8px;
          padding: 1.5rem;
        }

        .section-title {
          font-size: 1.2rem;
          color: #333;
          margin-bottom: 1rem;
        }

        .author-fields {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }

        .form-actions {
          display: flex;
          gap: 1rem;
          justify-content: flex-end;
          padding-top: 1rem;
          border-top: 1px solid #eee;
        }

        .btn {
          padding: 0.75rem 2rem;
          border: none;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .btn-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .btn-secondary {
          background: #f8f9fa;
          color: #333;
          border: 1px solid #dee2e6;
        }

        .btn-secondary:hover {
          background: #e9ecef;
        }

        @media (max-width: 768px) {
          .page-title {
            font-size: 2rem;
          }
          
          .form-container {
            padding: 1.5rem;
          }
          
          .author-fields {
            grid-template-columns: 1fr;
          }
          
          .form-actions {
            flex-direction: column;
          }
          
          .btn {
            width: 100%;
          }
        }
      `}</style>
    </>
  );
}
