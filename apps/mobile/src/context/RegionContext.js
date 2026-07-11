import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../lib/api';

const RegionContext = createContext(null);

export function RegionProvider({ children }) {
  const [regions, setRegions] = useState([]);
  const [regionId, setRegionIdState] = useState(null);

  useEffect(() => {
    reloadRegions();
  }, []);

  async function reloadRegions() {
    const data = await api.getRegions();
    setRegions(data);
    const saved = await AsyncStorage.getItem('selected_region');
    if (saved && data.find((r) => r._id === saved)) {
      setRegionIdState(saved);
    } else if (data[0]) {
      setRegionIdState(data[0]._id);
    }
  }

  const setRegionId = async (id) => {
    setRegionIdState(id);
    await AsyncStorage.setItem('selected_region', id);
  };

  const selectedRegion = regions.find((r) => r._id === regionId);

  return (
    <RegionContext.Provider value={{ regions, regionId, setRegionId, selectedRegion, reloadRegions }}>
      {children}
    </RegionContext.Provider>
  );
}

export function useRegion() {
  return useContext(RegionContext);
}
