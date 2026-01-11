import { render, screen, fireEvent } from '@testing-library/react';
import { useRouter } from 'next/router';
import HeroSlider from '@/components/HeroSlider/HeroSlider';

// Mock useRouter
jest.mock('next/router', () => ({
  useRouter: jest.fn(),
}));

const mockPush = jest.fn();
useRouter.mockReturnValue({
  push: mockPush,
});

const mockSlides = [
  {
    id: 1,
    title: 'Test Slide 1',
    imageUrl: '/images/slider-1.jpg',
    linkTo: '/test-page-1',
  },
  {
    id: 2,
    title: 'Test Slide 2',
    imageUrl: '/images/slider-2.jpg',
    linkTo: '/test-page-2',
  },
  {
    id: 3,
    title: 'Test Slide 3',
    imageUrl: '/images/slider-3.jpg',
    linkTo: null,
  },
];

describe('HeroSlider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders slider with slides', () => {
    render(<HeroSlider slides={mockSlides} />);
    
    expect(screen.getByText('Test Slide 1')).toBeInTheDocument();
    expect(screen.getByText('Test Slide 2')).toBeInTheDocument();
    expect(screen.getByText('Test Slide 3')).toBeInTheDocument();
  });

  it('renders fallback when no slides provided', () => {
    render(<HeroSlider slides={[]} />);
    
    expect(screen.getByText('Koniec odkładania. Czas tworzenia.')).toBeInTheDocument();
  });

  it('handles slide click with navigation', () => {
    render(<HeroSlider slides={mockSlides} />);
    
    const firstSlide = screen.getByText('Test Slide 1');
    fireEvent.click(firstSlide);
    
    expect(mockPush).toHaveBeenCalledWith('/test-page-1');
  });

  it('does not navigate when slide has no linkTo', () => {
    render(<HeroSlider slides={mockSlides} />);
    
    const thirdSlide = screen.getByText('Test Slide 3');
    fireEvent.click(thirdSlide);
    
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('renders navigation dots', () => {
    render(<HeroSlider slides={mockSlides} />);
    
    const dots = screen.getAllByRole('button');
    expect(dots).toHaveLength(3);
  });

  it('changes slide when dot is clicked', () => {
    render(<HeroSlider slides={mockSlides} />);
    
    const dots = screen.getAllByRole('button');
    fireEvent.click(dots[1]);
    
    // Check if the second slide becomes active
    expect(dots[1]).toHaveClass('active');
  });
});
