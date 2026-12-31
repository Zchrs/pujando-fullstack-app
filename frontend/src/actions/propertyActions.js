/* eslint-disable no-unused-vars */
/* eslint-disable no-debugger */
import axios from "axios";
import { types } from "../types/types";
import { io } from "socket.io-client";


export const setProperty = (propertyInfo) => {
    return {
      type: types.propertyView,
      payload: Array.isArray(propertyInfo) ? propertyInfo : [],
    };
  };

export const setAuctionsFiltered = (filtered) => {
    return {
      type: types.setFilteredAuctions,
      payload: Array.isArray(filtered) ? filtered : [],
    };
  };

export const clearProperty = (propertyInfo) => {
    return {
      type: types.REMOVE_PROPERTY,
      payload: Array.isArray(propertyInfo) ? propertyInfo : [],
    };
  };

  export const storagedProperty = (propertyInfo) => ({
    type: types.STORAGED_PROPERTY,
    payload: Array.isArray(propertyInfo) ? propertyInfo : [],
  });
  
  export const selectedProperty = (propertyInfo) => ({
    type: types.SELECTED_PROPERTY,
    payload: propertyInfo,
  });
  
  export const updateProperty = (propertyInfo) => ({
    type: types.UPDATE_PROPERTY,
    payload: Array.isArray(propertyInfo) ? propertyInfo : [],
  });

  export const setRatings = (ratings) => ({
    type: types.SET_RATINGS,
    payload: ratings,
  });


  export const moveFromAuctionsToRented = (productId) => async (dispatch, getState) => {
    // const { id: userId } = getState().auth.user;
  
    try {
      // Llamada a la API para mover el producto del carrito a la lista de deseos
      await axios.post(`${import.meta.env.VITE_APP_API_MOVE_TO_RENTED_URL}/${productId}`, {
        // user_id: userId,
        product_id: productId
      });
  
      // Despachar la acción para actualizar el estado en Redux
      dispatch({
        type: types.MOVE_FROM_AUCTIONS_TO_RENTED,
        payload: productId,
      });
    } catch (error) {
      console.error('Error al mover el inmueble a propiedades vendidas:', error);
    }
  };
  export const moveFromAuctionsToSold = (productId) => async (dispatch, getState) => {
    // const { id: userId } = getState().auth.user;
  
    try {
      // Llamada a la API para mover el producto del carrito a la lista de deseos
      await axios.post(`${import.meta.env.VITE_APP_API_MOVE_TO_SOLD_URL}/${productId}`, {
        // user_id: userId,
        product_id: productId
      });
  
      // Despachar la acción para actualizar el estado en Redux
      dispatch({
        type: types.MOVE_FROM_SELL_TO_SOLD,
        payload: productId,
      });
    } catch (error) {
      console.error('Error al mover el inmueble a propiedades vendidas:', error);
    }
  };


  export const fetchSellAuctions = (action) => async (dispatch) => {

    try {
      const response = await axios.get(`${import.meta.env.VITE_APP_API_GET_SELL_AUCTIONS_URL}/${action}`);
      const auctionsComplete = await Promise.all(response.data.map(async (propertyInfo) => {
        try {
          const imagesRes = await axios.get(`${import.meta.env.VITE_APP_API_GET_IMAGES_AUCTIONS_URL}/${propertyInfo.id}`);
          return {
            ...propertyInfo,
            images: imagesRes.data.images || [],
          };
        } catch (error) {
          console.error(`Error al obtener las imágenes para el inmueble ${propertyInfo.id}:`, error);
          return {
            ...propertyInfo,
            images: [],
          };
        }
      }));
      localStorage.setItem('leasesAuctions', JSON.stringify(auctionsComplete));
      dispatch(setProperty(auctionsComplete));
    } catch (error) {
      console.error('Error al obtener las propiedades vendidas:', error);
      dispatch(setProperty([])); // Asegurarse de despachar un array vacío en caso de error
    }
  };
  export const fetchSoldAuctions = (action) => async (dispatch) => {

    try {
      const response = await axios.get(`${import.meta.env.VITE_APP_API_GET_SOLD_AUCTIONS_URL}/${action}`);
      const auctionsComplete = await Promise.all(response.data.map(async (propertyInfo) => {
        try {
          const imagesRes = await axios.get(`${import.meta.env.VITE_APP_API_GET_IMAGES_AUCTIONS_URL}/${propertyInfo.id}`);
          return {
            ...propertyInfo,
            images: imagesRes.data.images || [],
          };
        } catch (error) {
          console.error(`Error al obtener las imágenes para el inmueble${propertyInfo.id}:`, error);
          return {
            ...propertyInfo,
            images: [],
          };
        }
      }));
      dispatch(setProperty(auctionsComplete));
    } catch (error) {
      console.error('Error al obtener los inmuebles vendidos:', error);
      dispatch(setProperty([])); // Asegurarse de despachar un array vacío en caso de error
    }
  };

  export const fetchRentedAuctions = (action) => async (dispatch) => {

    try {
      const response = await axios.get(`${import.meta.env.VITE_APP_API_GET_RENTED_AUCTIONS_URL}/${action}`);
      const auctionsComplete = await Promise.all(response.data.map(async (propertyInfo) => {
        try {
          const imagesRes = await axios.get(`${import.meta.env.VITE_APP_API_GET_IMAGES_AUCTIONS_URL}/${propertyInfo.id}`);
          return {
            ...propertyInfo,
            images: imagesRes.data.images || [],
          };
        } catch (error) {
          console.error(`Error al obtener las imágenes para el inmueble${propertyInfo.id}:`, error);
          return {
            ...propertyInfo,
            images: [],
          };
        }
      }));
      dispatch(setProperty(auctionsComplete));
    } catch (error) {
      console.error('Error al obtener las propiedades arrendadas:', error);
      dispatch(setProperty([])); // Asegurarse de despachar un array vacío en caso de error
    }
  };
  // export const fetchRentAuctions = (action) => async (dispatch) => {

  //   try {
  //     const response = await axios.get(`${import.meta.env.VITE_APP_API_GET_RENT_AUCTIONS_URL}/${action}`);
  //     const auctionsComplete = await Promise.all(response.data.map(async (propertyInfo) => {
  //       try {
  //         const imagesRes = await axios.get(`${import.meta.env.VITE_APP_API_GET_IMAGES_AUCTIONS_URL}/${propertyInfo.id}`);
  //         return {
  //           ...propertyInfo,
  //           images: imagesRes.data.images || [],
  //         };
  //       } catch (error) {
  //         console.error(`Error al obtener las imágenes para el inmueble${propertyInfo.id}:`, error);
  //         return {
  //           ...propertyInfo,
  //           images: [],
  //         };
  //       }
  //     }));
  //     localStorage.setItem('rentAuctions', JSON.stringify(auctionsComplete));
  //     dispatch(setProperty(auctionsComplete));
  //   } catch (error) {
  //     console.error('Error al obtener los inmuebles arrendados:', error);
  //     dispatch(setProperty([])); // Asegurarse de despachar un array vacío en caso de error
  //   }
  // };

  export const fetchRentAuctions = (action) => async (dispatch) => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_APP_API_GET_RENT_AUCTIONS_URL}/${action}`);
      const auctionsComplete = await Promise.all(response.data.map(async (propertyInfo) => {
        try {
          const imagesRes = await axios.get(`${import.meta.env.VITE_APP_API_GET_IMAGES_AUCTIONS_URL}/${propertyInfo.id}`);
          return {
            ...propertyInfo,
            images: imagesRes.data.images || [],
          };
        } catch (error) {
          console.error(`Error al obtener las imágenes para el inmueble ${propertyInfo.id}:`, error);
          return {
            ...propertyInfo,
            images: [],
          };
        }
      }));
      localStorage.setItem('leasesAuctions', JSON.stringify(auctionsComplete));
      dispatch(setProperty(auctionsComplete));
    } catch (error) {
      console.error('Error al obtener las propiedades arrendadas:', error);
      dispatch(setProperty([])); // Asegurarse de despachar un array vacío en caso de error
    }
};

  export const fetchAuctions = () => async (dispatch) => {
    try {

        // Consultar la base de datos si no hay productos en localStorage o si el array está vacío
        const response = await axios.get(import.meta.env.VITE_APP_API_GET_AUCTIONS_URL);
        const auctionsComplete = await Promise.all(response.data.map(async (propertyInfo) => {
            const imagesRes = await axios.get(`${import.meta.env.VITE_APP_API_GET_IMAGES_AUCTIONS_URL}/${propertyInfo.id}`);
            return {
                ...propertyInfo,
                images: imagesRes.data.images || [],
            };
        }));

        // Guardar los productos en localStorage después de la consulta
        localStorage.setItem('auctions', JSON.stringify(auctionsComplete));
        dispatch(setProperty(auctionsComplete));
        return auctionsComplete;
    } catch (error) {
        console.error('Error al obtener los productos:', error);
        dispatch(setProperty([])); // Asegurarse de despachar un array vacío en caso de error
        throw error;
    }
};

export const fetchAuctionsByFilter = (filters = {}) => async (dispatch) => {
  try {
    // Limpiar y mapear correctamente los filtros
    const cleanFilters = {
      ...(filters.sector && { sector: filters.sector }),
      ...(filters.type && { type: filters.type }),
      ...(filters.action && { action: filters.action }),
      ...(filters.budget && { budget: filters.budget }),
      ...(filters.ref && { ref: filters.ref }),
    };

    const params = new URLSearchParams(cleanFilters).toString();
    const url = `${import.meta.env.VITE_APP_API_GET_AUCTIONS_BY_FILTERS_URL}?${params}`;

    const response = await axios.get(url);
    
    const auctionsComplete = await Promise.all(
  response.data.results.map(async (filtered) => {
    const imagesRes = await axios.get(
      `${import.meta.env.VITE_APP_API_GET_IMAGES_AUCTIONS_URL}/${filtered.id}`
    );
    return {
      ...filtered,
      images: imagesRes.data.images || [],
    };
  })
);

    dispatch(setAuctionsFiltered(auctionsComplete));
    return auctionsComplete;
  } catch (error) {
    console.error("Error al obtener las propiedades filtradas:", error);
    dispatch(setAuctionsFiltered([]));
    throw error;
  }
};

export const fetchRecentAuctions = () => async (dispatch) => {
  try {
    // 1. Verificar si hay datos en localStorage
    const storedAuctions = localStorage.getItem('auctions');
    
    // 2. Si hay datos y no están vacíos, usarlos
    if (storedAuctions) {
      const parsedAuctions = JSON.parse(storedAuctions);
      if (Array.isArray(parsedAuctions) && parsedAuctions.length > 0) {
        dispatch(setProperty(parsedAuctions));
        return parsedAuctions;
      }
    }

    // 3. Si no hay datos válidos en localStorage, consultar la API
    const response = await axios.get(import.meta.env.VITE_APP_API_GET_RECENT_AUCTIONS_URL);
    
    // 4. Obtener imágenes para cada propiedad
    const auctionsComplete = await Promise.all(
      response.data.map(async (propertyInfo) => {
        try {
          const imagesRes = await axios.get(
            `${import.meta.env.VITE_APP_API_GET_IMAGES_AUCTIONS_URL}/${propertyInfo.id}`
          );
          return {
            ...propertyInfo,
            images: imagesRes.data?.images || [],
          };
        } catch (imageError) {
          console.error(`Error obteniendo imágenes para propiedad ${propertyInfo.id}:`, imageError);
          return {
            ...propertyInfo,
            images: [],
          };
        }
      })
    );

    // 5. Filtrar propiedades sin imágenes si es necesario (opcional)
    // const auctionsWithImages = auctionsComplete.filter(prop => prop.images.length > 0);

    // 6. Guardar en localStorage y actualizar el estado
    // localStorage.setItem('auctions', JSON.stringify(auctionsComplete));
    dispatch(setProperty(auctionsComplete));
    
    return auctionsComplete;
  } catch (error) {
    console.error('Error al obtener propiedades recientes:', error);
    
    // Intentar devolver datos de localStorage incluso si hay error en la API
    const fallbackAuctions = JSON.parse(localStorage.getItem('auctions') || '[]');
    dispatch(setProperty(fallbackAuctions));
    
    throw error;
  }
};


  // Función para escuchar actualizaciones de productos y actualizar localStorage
  export const listenForPropertyUpdates = () => (dispatch) => {
    const socket = io(import.meta.env.VITE_APP_API_WEBSOCKET_URL, {
      cors: true,
    });
  
    socket.on('connect', () => {
      console.log('Conectado al servidor de WebSocket');
    });
  
    socket.on('updateAuctions', (updatedAuctions) => {
      console.log('Productos actualizados:', updatedAuctions);
      // Actualizar productos en el estado y localStorage
      localStorage.setItem('auctions', JSON.stringify(updatedAuctions));
      dispatch(setProperty(updatedAuctions));
    });
  
    return () => {
      socket.disconnect();
    };
  };
  
  export const fetchAuctionsCategory = (category) => async (dispatch) => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_APP_API_GET_AUCTIONS_CATEGORY}?category=${category}`);
      const auctionsComplete = await Promise.all(response.data.map(async (propertyInfo) => {
        try {
          const imagesRes = await axios.get(`${import.meta.env.VITE_APP_API_GET_IMAGE_AUCTIONS_URL}/${propertyInfo.id}`);
          return {
            ...propertyInfo,
            images: imagesRes.data.images || [],
          };
        } catch (error) {
          console.error(`Error al obtener las imágenes para el producto ${propertyInfo.id}:`, error);
          return {
            ...propertyInfo,
            images: [],
          };
        }
      }));
      dispatch(setProperty(auctionsComplete));
    } catch (error) {
      console.error('Error al obtener los productos:', error);
      dispatch(setProperty([])); // Asegurarse de despachar un array vacío en caso de error
    }
  };
  export const fetchAuctionsAction = (action) => async (dispatch) => {

    try {
      const response = await axios.get(`${import.meta.env.VITE_APP_API_GET_AUCTIONS_ACTIONS_URL}/${action}`);
      const auctionsComplete = await Promise.all(response.data.map(async (propertyInfo) => {
        try {
          const imagesRes = await axios.get(`${import.meta.env.VITE_APP_API_GET_IMAGES_AUCTIONS_URL}/${propertyInfo.id}`);
          return {
            ...propertyInfo,
            images: imagesRes.data.images || [],
          };
        } catch (error) {
          console.error(`Error al obtener las imágenes para el producto ${propertyInfo.id}:`, error);
          return {
            ...propertyInfo,
            images: [],
          };
        }
      }));
      dispatch(setProperty(auctionsComplete));
    } catch (error) {
      console.error('Error al obtener los productos:', error);
      dispatch(setProperty([])); // Asegurarse de despachar un array vacío en caso de error
    }
  };
  

  export const fetchAuctionsById = (id) => async (dispatch) => {
    try {
      // Fetch product details by ID
      const response = await axios.get(`${import.meta.env.VITE_APP_API_GET_PROPERTY_URL}/${id}`);
      const propertyInfo = response.data;
  
      try {
        // Fetch product images by ID
        const imagesRes = await axios.get(`${import.meta.env.VITE_APP_API_GET_IMAGE_AUCTIONS_URL}/${id}`);
        const productWithImages = {
          ...propertyInfo,
          images: imagesRes.data.images || [],
        };
  
        // Dispatch action to update product in Redux store
        dispatch(setProperty([productWithImages]));
      } catch (error) {
        console.error(`Error al obtener las imágenes para el producto ${id}:`, error);
  
        // Dispatch action to update product without images in case of error
        const productWithoutImages = {
          ...propertyInfo,
          images: [],
        };
        dispatch(setProperty([productWithoutImages]));
      }
    } catch (error) {
      console.error(`Error al obtener el producto con ID ${id}:`, error);
      dispatch(setProperty([])); // Asegurarse de despachar un array vacío en caso de error
    }
  };

  export const addRating = async (productId, userId, rating) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_APP_API_ADD_RATING_URL}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ product_id: productId, user_id: userId, rating }), // Aquí asegúrate de enviar product_id y user_id
      });
  
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
  
      const data = await response.json();
      console.log(data.message);
      return data;
    } catch (error) {
      console.error('Error adding rating:', error);
      throw error;
    }
  };
  
  export const fetchAuctionsRatings = (productIds) => async (dispatch) => {
    try {
      const responses = await Promise.all(
        productIds.map((id) => axios.get(`${import.meta.env.VITE_APP_API_GET_RATING_URL}/${id}`))
      );
  
      const ratings = responses.reduce((acc, response, index) => {
        const productId = productIds[index];
        acc[productId] = response.data;
        return acc;
      }, {});
  
      dispatch(setRatings(ratings));
    } catch (error) {
      console.error('Error fetching product ratings:', error);
    }
  };