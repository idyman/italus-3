import { ImageWithFallback } from "./figma/ImageWithFallback";

interface IPhoneMockupProps {
  screenImage: string;
  alt?: string;
  fallbackLabel?: string;
  className?: string;
  frameClassName?: string;
  onClick?: () => void;
  onScreenError?: () => void;
}

export function IPhoneMockup({
  screenImage,
  alt = "iPhone Mockup",
  fallbackLabel,
  className = "",
  frameClassName = "",
  onClick,
  onScreenError,
}: IPhoneMockupProps) {
  return (
    <div 
      className={`relative inline-block ${className}`}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <div className={`iphone-17 ${frameClassName}`}>
        <div className="side-button" />
        <div className="camera-control" />
        <div className="screen">
          <div className="status-bar" aria-hidden="true">
            <span className="status-time">9:41</span>
            <span className="status-icons">
              <span className="cellular-bars">
                <span />
                <span />
                <span />
                <span />
              </span>
              <span className="wifi-icon" />
              <span className="battery-icon">
                <span />
              </span>
            </span>
          </div>
          <div className="dynamic-island" />
          <ImageWithFallback
            src={screenImage}
            alt={alt}
            fallbackLabel={fallbackLabel || alt}
            onError={onScreenError}
            className="mockup-screen-image"
          />
        </div>
      </div>
    </div>
  );
}
