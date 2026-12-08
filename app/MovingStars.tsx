"use client";

import React from "react";

export default function MovingStars() {
    const stars = React.useMemo(() => {
        return Array.from({ length: 70 }, (_, index) => ({
            id: index,
            left: (index * 37) % 100,
            top: (index * 61) % 100,
            delay: (index * 17) % 8,
            duration: 10 + ((index * 29) % 10),
            size: 1 + ((index * 13) % 3),
            opacity: 0.35 + (((index * 23) % 65) / 100),
        }));
    }, []);

    return (
        <div className="stars-background pointer-events-none fixed inset-0 z-0 overflow-hidden">
            {stars.map((star) => (
                <span
                    key={star.id}
                    className="star"
                    style={
                        {
                            left: `${star.left}%`,
                            top: `${star.top}%`,
                            width: `${star.size}px`,
                            height: `${star.size}px`,
                            opacity: star.opacity,
                            animationDelay: `${star.delay}s`,
                            "--star-duration": `${star.duration}s`,
                        } as React.CSSProperties
                    }
                />
            ))}

            <span className="shooting-star shooting-star-one" />
            <span className="shooting-star shooting-star-two" />
            <span className="shooting-star shooting-star-three" />
        </div>
    );
}
