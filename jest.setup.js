import '@testing-library/jest-dom';

// Mock Next.js router
jest.mock('next/router', () => ({
  useRouter() {
    return {
      route: '/',
      pathname: '/',
      query: {},
      asPath: '/',
      push: jest.fn(),
      pop: jest.fn(),
      reload: jest.fn(),
      back: jest.fn(),
      prefetch: jest.fn().mockResolvedValue(undefined),
      beforePopState: jest.fn(),
      events: {
        on: jest.fn(),
        off: jest.fn(),
        emit: jest.fn(),
      },
      isFallback: false,
    };
  },
}));

// Mock Next.js Image component
jest.mock('next/image', () => {
  return function MockedImage({ src, alt, ...props }) {
    return <img src={src} alt={alt} {...props} />;
  };
});

// Mock CSS modules
jest.mock('*.module.scss', () => ({}));

// Mock environment variables
process.env.WORDPRESS_GRAPHQL_ENDPOINT = 'https://api.kupmax.pl/graphql';
process.env.WOOCOMMERCE_URL = 'https://api.kupmax.pl';
process.env.WC_CONSUMER_KEY = 'test_key';
process.env.WC_CONSUMER_SECRET = 'test_secret';
