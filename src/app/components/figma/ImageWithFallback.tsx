import React, { useState } from 'react'
import { getResponsiveImageProps } from '../../../lib/imageUrls'

const ERROR_IMG_SRC =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODgiIGhlaWdodD0iODgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgc3Ryb2tlPSIjMDAwIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBvcGFjaXR5PSIuMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIzLjciPjxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjU2IiBoZWlnaHQ9IjU2IiByeD0iNiIvPjxwYXRoIGQ9Im0xNiA1OCAxNi0xOCAzMiAzMiIvPjxjaXJjbGUgY3g9IjUzIiBjeT0iMzUiIHI9IjciLz48L3N2Zz4KCg=='

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string;
}

export function ImageWithFallback(props: ImageWithFallbackProps) {
  const [didError, setDidError] = useState(false)

  const handleError = (event: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setDidError(true)
    props.onError?.(event)
  }

  const { src, alt, style, className, fallbackLabel, onError, ...rest } = props
  const responsiveProps = getResponsiveImageProps(src)

  return didError ? (
    <div
      className={`inline-block bg-gray-100 text-center align-middle ${className ?? ''}`}
      style={style}
    >
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 text-center text-gray-500">
        <img src={ERROR_IMG_SRC} alt="Error loading image" {...rest} data-original-url={src} className="h-8 w-8 opacity-50" />
        {fallbackLabel && (
          <span className="max-w-full text-xs font-medium uppercase tracking-[0.12em] text-gray-500">
            {fallbackLabel}
          </span>
        )}
      </div>
    </div>
  ) : (
    <img {...responsiveProps} alt={alt} className={className} style={style} {...rest} onError={handleError} />
  )
}
