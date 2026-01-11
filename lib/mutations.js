import { gql } from '@apollo/client';

// Mutacja do tworzenia wpisu w gośćcu
export const CREATE_GUESTBOOK_ENTRY = gql`
  mutation CreateGuestbookEntry($input: CreatePostInput!) {
    createPost(input: $input) {
      post {
        id
        databaseId
        title
        content
        status
        date
        modified
        postFields {
          authorName
          authorEmail
          message
          productRef
        }
      }
      clientMutationId
    }
  }
`;

// Mutacja do tworzenia komentarza
export const CREATE_COMMENT = gql`
  mutation CreateComment($input: CreateCommentInput!) {
    createComment(input: $input) {
      comment {
        id
        databaseId
        content
        date
        author {
          node {
            name
            email
          }
        }
        commentedOn {
          node {
            id
            title
          }
        }
      }
      clientMutationId
    }
  }
`;

// Mutacja do tworzenia custom post type (jeśli masz dedykowany CPT dla gośćca)
export const CREATE_GUESTBOOK_CPT = gql`
  mutation CreateGuestbookEntry($input: CreateGuestbookEntryInput!) {
    createGuestbookEntry(input: $input) {
      guestbookEntry {
        id
        databaseId
        title
        content
        status
        date
        guestbookFields {
          nickname
          message
          email
          productRef
          isApproved
        }
      }
      clientMutationId
    }
  }
`;

// Query do pobierania wpisów z gośćca
export const GET_GUESTBOOK_ENTRIES = gql`
  query GetGuestbookEntries($first: Int = 10, $after: String) {
    guestbookEntries(first: $first, after: $after, where: { status: PUBLISH }) {
      nodes {
        id
        databaseId
        title
        content
        date
        guestbookFields {
          nickname
          message
          email
          productRef
          isApproved
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
    }
  }
`;

// Query do pobierania pojedynczego wpisu
export const GET_GUESTBOOK_ENTRY = gql`
  query GetGuestbookEntry($id: ID!) {
    guestbookEntry(id: $id) {
      id
      databaseId
      title
      content
      date
      status
      guestbookFields {
        nickname
        message
        email
        productRef
        isApproved
      }
    }
  }
`;

// WooCommerce Cart Mutations
export const ADD_TO_CART = gql`
  mutation AddToCart($input: AddToCartInput!) {
    addToCart(input: $input) {
      cartItem {
        key
        product {
          node {
            id
            name
            price
            image {
              sourceUrl
            }
          }
        }
        quantity
        subtotal
        total
      }
      cart {
        contents {
          nodes {
            key
            product {
              node {
                id
                name
                price
                image {
                  sourceUrl
                }
              }
            }
            quantity
            subtotal
            total
          }
        }
        subtotal
        total
        totalTax
        shippingTotal
        needsShippingAddress
      }
    }
  }
`;

export const UPDATE_CART_ITEM = gql`
  mutation UpdateCartItem($input: UpdateCartItemInput!) {
    updateCartItem(input: $input) {
      cartItem {
        key
        product {
          node {
            id
            name
            price
          }
        }
        quantity
        subtotal
        total
      }
      cart {
        contents {
          nodes {
            key
            product {
              node {
                id
                name
                price
              }
            }
            quantity
            subtotal
            total
          }
        }
        subtotal
        total
      }
    }
  }
`;

export const REMOVE_CART_ITEM = gql`
  mutation RemoveCartItem($input: RemoveCartItemInput!) {
    removeCartItem(input: $input) {
      cartItem {
        key
        product {
          node {
            id
            name
          }
        }
      }
      cart {
        contents {
          nodes {
            key
            product {
              node {
                id
                name
                price
              }
            }
            quantity
            subtotal
            total
          }
        }
        subtotal
        total
      }
    }
  }
`;

export const GET_CART = gql`
  query GetCart {
    cart {
      contents {
        nodes {
          key
          product {
            node {
              id
              databaseId
              name
              price
              image {
                sourceUrl
              }
            }
          }
          quantity
          subtotal
          total
        }
      }
      subtotal
      total
      totalTax
      shippingTotal
      needsShippingAddress
    }
  }
`;

export const CHECKOUT = gql`
  mutation Checkout($input: CheckoutInput!) {
    checkout(input: $input) {
      order {
        id
        orderNumber
        status
        total
        date
      }
      customer {
        id
        email
      }
      result
      redirect
    }
  }
`;
