/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import styled from 'styled-components';
import { getImg } from '../../globalActions';
import { Id } from 'react-country-flags-select';


export const Slider = () => {
  
  //   const product = useSelector(state => state.product.selectedProduct);
  const propertyThumbs = useSelector(state => state.auctions.selectedProperty || []);
  let images = propertyThumbs.images || [];

  const image = {
    Id: propertyThumbs.id,
    img_url: propertyThumbs.image
  };

  const allImagesSlider = image ? [image, ...images] : images;


  const location = useLocation();
  const [currentIndex, setCurrentIndex] = useState(0);

  const goToIndex = (index) => {
    setCurrentIndex(index);
  };

  const goToPrevSlide = () => {
    let index = currentIndex - 1;
    if (index < 0) index = allImagesSlider.length - 1;
    setCurrentIndex(index);
  };

  const goToNextSlide = () => {
    let index = currentIndex + 1;
    if (index >= allImagesSlider.length) index = 0;
    setCurrentIndex(index);
  };

  return (
    <SliDer>
        <div className="slider-container">
          <button className='prev' onClick={goToPrevSlide}></button>
          <div className="slider">
          <div className="slide">
  {allImagesSlider.length > 0 ? (
    <img loading='lazy' src={allImagesSlider[currentIndex]?.img_url} alt="" />
    // <img loading='lazy' src={getImg('jpg', `${images[currentIndex].img_url}`, 'webp')} alt="" />
  ) : (
    <p>No hay imágenes disponibles</p>
  )}
</div>
          </div>
          <button className='next' onClick={goToNextSlide}></button>
          <div className="thumbs">
            {allImagesSlider.map((thumb, index) => (
              <div
                key={index}
                className={index === currentIndex ? 'thumb activesl' : 'thumb'}
                onClick={() => goToIndex(index)}
              >
                <img
                  loading='lazy'
                  src={thumb.img_url}
                  // src={getImg('jpg', `${thumb}`, 'webp')}
                  alt="" />
              </div>
            ))}
          </div>
        </div>
    </SliDer>
  );
};

const SliDer = styled.section`
.slider-container {
    position: relative;
    display: grid;
    /* border: 1px solid #2C2C35; */
    align-items: start;
    width: fit-content;
    height: fit-content;
    gap: 8px;

    button{
        background: transparent;
        outline: none;
        border: none;

        &:active{
            outline: none;
            border: none;
        }
        &:visited{
            border: none;
            outline: none;
        }
        &:focus{
            border: none;
            outline: none;
        }
    }
    .activesl {
      transform: translateX(0);
      width: 100%;
      border-bottom: #FFC400 3px solid;
      // box-shadow: 1px 1px 1px #000000;
      img{
        height: 100%;
        object-fit: cover;
      }
    }
    
  }
  
  .slider {
    position: relative;
    display: flex;
    overflow: hidden;
    width: 100%; /* Cambiar el ancho del slider según tus necesidades */
    height: 350px; /* Cambiar la altura del slider según tus necesidades */
    align-items: center;
  }
  
  .slide {
    align-items: center;
    position: relative;
    flex: 0 0 auto;
    width: 100%;
    height: 100%;
    transition: transform 0.5s ease-in-out;
    border-radius: 10px;
    overflow: hidden;
    /* border: #FFC400 solid 1px; */
    
    img{
      margin: auto;
      border-radius: 15px;
        object-fit: cover;
        width: 100%;
      @media (max-width: 860px) {
        width: 150%;
        object-fit: cover;
        margin-left: -100px;
      }
    }

  }
  

  /* Estilos para los botones de "Prev" y "Next" */
  .next {
    display: grid;
    right: -10px;
    margin: auto;
    bottom: 0;
    top: 0;
    position: absolute;
    width: 45px;
    height: 40px;
    // border: #2C2C35 1px solid;



    &::before{
        position: absolute;
        margin: auto;
        left: 3px;
        display: block;
        content: "";
        clip-path: polygon(90% 0, 40% 50%, 90% 100%, 75% 100%, 25% 50%, 75% 0);
        background: rgba(20, 20, 25, 0.54);
        transform: rotateZ(-180deg) scale(0.7);
        width: 100%;
        height: 100%;
        transition: all ease .3s;
        
    }
    &:hover::before{
        background: rgba(20, 20, 25, 0.78);
        transform: rotateZ(-180deg) scale(1);
    }

}
.prev {
    display: grid;
    margin: auto;
    bottom: 0;
    top: 0;
    left: -16px;
    position: absolute;
    width: 45px;
    height: 40px;
    border: #2C2C35 1px solid;
    z-index: 10;


    &::before{
        position: absolute;
        margin: auto;
        left: 3px;
        display: block;
        content: "";
        clip-path: polygon(90% 0, 40% 50%, 90% 100%, 75% 100%, 25% 50%, 75% 0);
        background: rgba(20, 20, 25, 0.34);
        width: 100%;
        height: 100%;
        transition: all ease .3s;
        transform: scale(0.7);
    }
    &:hover::before{
        background: rgba(20, 20, 25, 0.58);
        transform: scale(1);
    }
  }

  .thumbs{
    display: flex;
    // grid-template-columns: repeat(5, 1fr);
    gap: 5px;
    width: 100%;
    height: 80px;
    // background: #141419;
  }
  .thumb{
    position: relative;
    display: grid;
    width: 100%;
    height: 100%;
    overflow: hidden;

    img{
      top: 0;
      left: 0;
      position: absolute;
      border-radius: 10px;
      object-fit: cover;
      height: 100%;
      width: 100%;
    }
  }
`