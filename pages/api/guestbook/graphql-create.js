import { getApolloClient } from '../../../lib/apollo-client';
import { CREATE_GUESTBOOK_ENTRY, CREATE_COMMENT } from '../../../lib/mutations';

/**
 * API endpoint do tworzenia wpisów w gośćcu przez GraphQL
 */
export default async function handler(req, res) {
  // Tylko metoda POST
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { nickname, message, email, productRef, type = 'post' } = req.body || {};

    // Walidacja podstawowych danych
    if (!nickname || !message) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        details: 'nickname and message are required' 
      });
    }

    // Walidacja długości
    if (String(message).length > 280) {
      return res.status(400).json({ 
        error: 'Message too long',
        details: 'Message cannot exceed 280 characters' 
      });
    }

    if (String(nickname).length > 40) {
      return res.status(400).json({ 
        error: 'Nickname too long',
        details: 'Nickname cannot exceed 40 characters' 
      });
    }

    // Czyszczenie danych
    const cleanNickname = String(nickname).replace(/<[^>]*>/g, '').trim().slice(0, 40);
    const cleanMessage = String(message).replace(/<[^>]*>/g, '').trim().slice(0, 280);
    const cleanEmail = email ? String(email).trim().slice(0, 100) : null;
    const cleanProductRef = productRef ? String(productRef).slice(0, 120) : null;

    // Pobierz Apollo Client
    const client = getApolloClient();

    let result;

    if (type === 'comment' && req.body.postId) {
      // Tworzenie komentarza
      result = await client.mutate({
        mutation: CREATE_COMMENT,
        variables: {
          input: {
            clientMutationId: `comment-${Date.now()}-${Math.random()}`,
            commentOn: req.body.postId,
            content: cleanMessage,
            author: cleanNickname,
            authorEmail: cleanEmail,
            status: 'HOLD' // Czeka na moderację
          }
        },
        errorPolicy: 'all'
      });

      if (result.errors && result.errors.length > 0) {
        console.error('GraphQL errors:', result.errors);
        return res.status(400).json({
          error: 'GraphQL mutation failed',
          details: result.errors[0].message,
          graphQLErrors: result.errors
        });
      }

      return res.status(200).json({
        success: true,
        type: 'comment',
        data: result.data?.createComment?.comment,
        id: result.data?.createComment?.comment?.databaseId
      });

    } else {
      // Tworzenie posta w gośćcu
      result = await client.mutate({
        mutation: CREATE_GUESTBOOK_ENTRY,
        variables: {
          input: {
            clientMutationId: `guestbook-${Date.now()}-${Math.random()}`,
            title: cleanNickname,
            content: cleanMessage,
            status: 'PENDING', // Czeka na moderację
            postFormat: 'STANDARD',
            // Custom fields (jeśli są skonfigurowane w WordPress)
            postFields: {
              authorName: cleanNickname,
              authorEmail: cleanEmail,
              message: cleanMessage,
              productRef: cleanProductRef
            }
          }
        },
        errorPolicy: 'all'
      });

      if (result.errors && result.errors.length > 0) {
        console.error('GraphQL errors:', result.errors);
        
        // Sprawdź czy błąd dotyczy custom fields
        const isCustomFieldError = result.errors.some(error => 
          error.message.includes('postFields') || 
          error.message.includes('Field') ||
          error.message.includes('Unknown argument')
        );

        if (isCustomFieldError) {
          // Spróbuj ponownie bez custom fields
          try {
            const retryResult = await client.mutate({
              mutation: CREATE_GUESTBOOK_ENTRY,
              variables: {
                input: {
                  clientMutationId: `guestbook-retry-${Date.now()}-${Math.random()}`,
                  title: cleanNickname,
                  content: cleanMessage,
                  status: 'PENDING'
                }
              },
              errorPolicy: 'all'
            });

            if (retryResult.errors && retryResult.errors.length > 0) {
              throw new Error(retryResult.errors[0].message);
            }

            return res.status(200).json({
              success: true,
              type: 'post',
              data: retryResult.data?.createPost?.post,
              id: retryResult.data?.createPost?.post?.databaseId,
              note: 'Created without custom fields'
            });

          } catch (retryError) {
            console.error('Retry failed:', retryError);
            return res.status(400).json({
              error: 'GraphQL mutation failed after retry',
              details: retryError.message
            });
          }
        }

        return res.status(400).json({
          error: 'GraphQL mutation failed',
          details: result.errors[0].message,
          graphQLErrors: result.errors
        });
      }

      return res.status(200).json({
        success: true,
        type: 'post',
        data: result.data?.createPost?.post,
        id: result.data?.createPost?.post?.databaseId
      });
    }

  } catch (error) {
    console.error('Guestbook GraphQL create error:', error);
    
    // Sprawdź czy to błąd sieci/połączenia
    if (error.networkError) {
      return res.status(502).json({
        error: 'Network error',
        details: 'Cannot connect to WordPress GraphQL endpoint',
        networkError: error.networkError.message
      });
    }

    // Sprawdź czy to błąd GraphQL
    if (error.graphQLErrors && error.graphQLErrors.length > 0) {
      return res.status(400).json({
        error: 'GraphQL error',
        details: error.graphQLErrors[0].message,
        graphQLErrors: error.graphQLErrors
      });
    }

    return res.status(500).json({
      error: 'Server error',
      details: error.message || 'Unknown error occurred'
    });
  }
}
