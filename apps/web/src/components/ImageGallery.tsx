import { Image } from '@paisen/types';
import Masonry from 'react-masonry-css';
import { ImageCard } from './ImageCard';

interface ImageGalleryProps {
  images: Image[];
  onDelete: () => void;
}

export function ImageGallery({ images, onDelete }: ImageGalleryProps) {
  const breakpointColumns = {
    default: 4,
    1536: 4,
    1280: 3,
    1024: 3,
    768: 2,
    640: 1,
  };

  return (
    <Masonry
      breakpointCols={breakpointColumns}
      className="flex -ml-4 w-auto"
      columnClassName="pl-4 bg-clip-padding"
    >
      {images.map((image) => (
        <ImageCard key={image.id} image={image} onDelete={onDelete} />
      ))}
    </Masonry>
  );
}
