/* eslint-disable no-unused-vars */
import { createPortal } from "react-dom";
import PropTypes from 'prop-types';
import { UpdateProperty, AuctionDetail } from "../../index";
import styled from "styled-components";




export const Modal = ({ name, image, img, btn, click, component1, component2, product, children }) => {
  return createPortal(
    <ModalWindow>
      <div className="modal" id="modal">
        <span className="span" onClick={click}></span>
        <div className="modal-container">
          {component1 && <div className="modal-contain">
            <AuctionDetail item={product} />
          </div>}
          {component2 && (<div className="modal-contain">
            <UpdateProperty />
          </div>)}
          {btn && (<button onClick={click}>Cerrar</button>)}
        </div>
      </div>
    </ModalWindow>,
    document.getElementById("modal-container")
  );
};

Modal.propTypes = {
  component1: PropTypes.bool,
  component2: PropTypes.bool,
  click: PropTypes.func,
  children: PropTypes.node, // Prop type for children
};

const ModalWindow = styled.div`
  @keyframes pjModalIn {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .modal {
    display: grid !important;
    background: rgba(5, 6, 8, 0.78) !important;
    backdrop-filter: blur(4px);
    position: fixed;
    z-index: 9999;
    inset: 0;
    width: 100%;
    height: 100%;
    min-height: 100vh;
    padding: 16px;
    place-items: center;

    .span {
      display: grid;
      position: absolute;
      background: #1E222A;
      border: 1px solid #2E333D;
      border-radius: 50%;
      width: 36px;
      height: 36px;
      right: 16px;
      top: 16px;
      place-items: center;
      cursor: pointer;
      z-index: 30;
      transition: background 0.2s, border-color 0.2s;

      &:hover {
        background: #FFC107;
        border-color: #FFC107;

        &::before {
          background: #111317;
        }
      }

      &::before {
        background: #F5F5F7;
        content: "";
        position: relative;
        width: 14px;
        height: 14px;
        clip-path: polygon(10% 0, 0 10%, 40% 50%, 0 90%, 10% 100%, 50% 60%, 90% 100%, 100% 90%, 59% 50%, 100% 10%, 90% 0, 50% 40%);
      }
    }

    &-container {
      animation: pjModalIn 0.2s ease both;
      position: relative;
      width: min(92%, 1100px);
      max-height: calc(100dvh - 32px);
      z-index: 20;
      display: grid !important;
      overflow-y: auto;
      overscroll-behavior: contain;
      background: #181B20;
      border: 1px solid #2A2E37;
      border-top: 4px solid #FFC107;
      border-radius: 16px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      color: #EDEDEF;
      padding: 24px;
      gap: 20px;

      @media (max-width: 720px) {
        padding: 16px;
        width: 100%;
      }

      p {
        font-size: 14px;
        color: #9CA3AF;
      }

      button {
        justify-self: start;
        padding: 10px 18px;
        border-radius: 999px;
        border: 1px solid #2A2E37;
        background: #1E222A;
        color: #EDEDEF;
        font-weight: 650;
        cursor: pointer;

        &:hover {
          border-color: rgba(255, 193, 7, 0.5);
          color: #FFFFFF;
        }
      }
    }

    &-contain {
      display: grid !important;
    }

    &-content {
      display: flex;
    }

    &-group {
      display: grid;
    }
  }
`;
