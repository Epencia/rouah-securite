import React, { useState, useEffect } from 'react';
import { Text, View, StyleSheet, FlatList, TouchableOpacity, Alert, Dimensions } from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ControleAccesListe() {
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [scannedCodes, setScannedCodes] = useState([]);

  // Request camera permissions
  const getCameraPermissions = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === 'granted');
  };

  // Load scan history from AsyncStorage
  const loadHistory = async () => {
    try {
      const history = await AsyncStorage.getItem('qrCodeHistory');
      if (history) {
        setScannedCodes(JSON.parse(history));
      }
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  // Save scanned code to AsyncStorage
  const saveCodeToHistory = async (code) => {
    try {
      // Check for duplicate code
      if (scannedCodes.some(item => item.code === code)) {
        Alert.alert('Information', 'Ce code est déjà dans l’historique.');
        setScanned(false);
        return;
      }

      const newEntry = {
        id: Date.now().toString(),
        code,
        timestamp: new Date().toLocaleString(),
      };
      const updatedHistory = [newEntry, ...scannedCodes];
      setScannedCodes(updatedHistory);
      await AsyncStorage.setItem('qrCodeHistory', JSON.stringify(updatedHistory));
      Alert.alert('Succès', `Code scanné : ${code}`);
    } catch (error) {
      console.error('Error saving code:', error);
      Alert.alert('Erreur', 'Impossible d’enregistrer le code.');
    }
    setScanned(false);
  };

  // Clear entire scan history
  const clearHistory = async () => {
    try {
      await AsyncStorage.removeItem('qrCodeHistory');
      setScannedCodes([]);
      Alert.alert('Succès', 'Historique effacé.');
    } catch (error) {
      console.error('Error clearing history:', error);
      Alert.alert('Erreur', 'Impossible de supprimer l’historique.');
    }
  };

  // Delete individual code from history
  const deleteCode = async (id) => {
    try {
      const updatedHistory = scannedCodes.filter(item => item.id !== id);
      setScannedCodes(updatedHistory);
      await AsyncStorage.setItem('qrCodeHistory', JSON.stringify(updatedHistory));
      Alert.alert('Succès', 'Code supprimé.');
    } catch (error) {
      console.error('Error deleting code:', error);
      Alert.alert('Erreur', 'Impossible de supprimer le code.');
    }
  };

  useEffect(() => {
    getCameraPermissions();
    loadHistory();
  }, []);

  const handleBarCodeScanned = ({ type, data }) => {
    if (scanned) return;
    setScanned(true);
    saveCodeToHistory(data);
  };

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Demande d’autorisation de caméra...</Text>
        <TouchableOpacity onPress={getCameraPermissions} style={styles.button}>
          <Text style={styles.buttonText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Pas d’accès à la caméra</Text>
      </View>
    );
  }

  const renderCodeItem = ({ item }) => (
    <View style={styles.codeItem}>
      <View style={styles.codeContent}>
        <Text style={styles.codeText}>{item.code}</Text>
        <Text style={styles.timestampText}>{item.timestamp}</Text>
      </View>
      <TouchableOpacity onPress={() => deleteCode(item.id)} style={styles.deleteButton}>
        <MaterialCommunityIcons name="delete" size={24} color="#dc3545" />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      />
      <View style={styles.historyContainer}>
        <View style={styles.header}>
          <Text style={styles.headerText}>Codes Scannés</Text>
          <TouchableOpacity
            onPress={clearHistory}
            style={[styles.clearButton, { opacity: scannedCodes.length === 0 ? 0.5 : 1 }]}
            disabled={scannedCodes.length === 0}
          >
            <Text style={styles.clearButtonText}>Effacer Tout</Text>
          </TouchableOpacity>
        </View>
        {scannedCodes.length === 0 ? (
          <Text style={styles.noCodesText}>Aucun code scanné.</Text>
        ) : (
          <FlatList
            data={scannedCodes.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))}
            renderItem={renderCodeItem}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
          />
        )}
      </View>
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  camera: {
    flex: 0.5,
  },
  historyContainer: {
    flex: 0.5,
    padding: 15,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  headerText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  clearButton: {
    backgroundColor: '#dc3545',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 5,
  },
  clearButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  list: {
    paddingBottom: 20,
  },
  codeItem: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginVertical: 5,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeContent: {
    flex: 1,
  },
  codeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  timestampText: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  deleteButton: {
    padding: 5,
  },
  noCodesText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 20,
  },
  text: {
    fontSize: 18,
    color: '#333',
    textAlign: 'center',
    marginVertical: 20,
  },
  button: {
    backgroundColor: '#0099cc',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});