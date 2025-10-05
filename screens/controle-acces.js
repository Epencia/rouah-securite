import React, { useState, useEffect } from 'react';
import { Text, View, StyleSheet, Image, Alert, TouchableOpacity, Dimensions, Modal } from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function ControleAcces() {
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [facing, setFacing] = useState('back');
  const [torch, setTorch] = useState(false);
  const [data, setData] = useState(null);
  const [scannedCode, setScannedCode] = useState('');
  const [modalVisible, setModalVisible] = useState(false);

  // Define getCameraPermissions at component level
  const getCameraPermissions = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === 'granted');
  };

  useEffect(() => {
    getCameraPermissions();
  }, []);

  const callApi = async (code, action = 'fetch', motif = null) => {
    try {
      //console.log('Calling API with:', { code_acteur: code, action, motif });
      let url = `https://rouah.net/api/securite-scolaire.php?code_acteur=${encodeURIComponent(code)}&action=${encodeURIComponent(action)}`;
      if (motif) {
        url += `&motif=${encodeURIComponent(motif)}`;
      }
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const result = await response.json();
      //console.log('API Response:', result);
      if (result.success) {
        setData(result.data);
        setModalVisible(true); // Open modal on success
        if (action === 'insert') {
          Alert.alert('Succès', result.message);
        }
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      //console.error('API Error:', error.message);
      Alert.alert('Erreur', error.message);
      setScanned(false);
      setScannedCode('');
      setModalVisible(false);
    }
  };

  const handleBarCodeScanned = ({ type, data }) => {
    if (data.length === 6 && /^\d+$/.test(data)) {
      setScanned(true);
      setScannedCode(data); // Display scanned code in OTP boxes
      callApi(data, 'fetch'); // Fetch actor details without inserting
    } else {
      Alert.alert('Erreur', 'Le code scanné doit contenir exactement 6 chiffres.');
      setScanned(false);
    }
  };

  const resetScan = () => {
    setScanned(false);
    setData(null);
    setScannedCode('');
    setModalVisible(false); // Close modal
  };

  if (hasPermission === null) {
    return (
      <View style={styles.permissionContainer}>
        <MaterialCommunityIcons color="#0099cc" name="camera-flip-outline" size={150} />
        <Text style={styles.permissionText}>Demande d’autorisation de caméra !</Text>
        <TouchableOpacity onPress={getCameraPermissions} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (hasPermission === false) {
    return <Text style={styles.errorText}>Pas d’accès à la caméra</Text>;
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing={facing}
        enableTorch={torch}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.rectangleContainer}>
            <View style={styles.rectangle} />
          </View>
          <View style={styles.topButtonContainer}>
            <TouchableOpacity style={styles.button} onPress={() => setFacing(current => (current === 'back' ? 'front' : 'back'))}>
              <MaterialCommunityIcons color="white" name="camera-flip" size={30} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={() => setTorch(current => !current)}>
              <MaterialCommunityIcons color="white" name={torch ? 'flashlight-off' : 'flashlight'} size={30} />
            </TouchableOpacity>
          </View>
          <View style={styles.bottomInputContainer}>
            <Text style={styles.inputLabel}>Code scanné :</Text>
            <View style={styles.otpContainer}>
              {[...Array(6)].map((_, index) => (
                <View key={index} style={styles.otpBox}>
                  <Text style={styles.otpBoxText}>{scannedCode[index] || ''}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </CameraView>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={resetScan}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            {data ? (
              <View style={styles.infoContainer}>
                {data.photo_acteur && (
                  <Image
                    source={{ uri: `data:image/${data.type_photo_acteur};base64,${data.photo_acteur}` }}
                    style={styles.photo}
                  />
                )}
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Nom et Prénom:</Text>
                  <Text style={styles.infoText}>{data.nom_prenom_acteur}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Date de naissance:</Text>
                  <Text style={styles.infoText}>{data.date_naissance_acteur}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Lieu de naissance:</Text>
                  <Text style={styles.infoText}>{data.lieu_naissance_acteur}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Activité:</Text>
                  <Text style={styles.infoText}>{data.activite_acteur}</Text>
                </View>
                <View style={styles.buttonContainer}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.entryButton]}
                    onPress={() => callApi(data.code_acteur, 'insert', 'Entrée')}
                  >
                    <Text style={styles.buttonText}>Valider l'entrée</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.exitButton]}
                    onPress={() => callApi(data.code_acteur, 'insert', 'Sortie')}
                  >
                    <Text style={styles.buttonText}>Valider la sortie</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.cancelButton]}
                    onPress={resetScan}
                  >
                    <Text style={styles.buttonText}>Annuler</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <Text style={styles.errorText}>Aucune donnée valide scannée.</Text>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rectangleContainer: {
    position: 'absolute',
    borderColor: 'white',
    borderWidth: 2,
    borderRadius: 10,
    width: 250,
    height: 250,
  },
  rectangle: {
    flex: 1,
  },
  topButtonContainer: {
    position: 'absolute',
    top: 50,
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 30,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#000000a0',
    padding: 10,
    borderRadius: 5,
  },
  bottomInputContainer: {
    position: 'absolute',
    bottom: 50,
    width: '100%',
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 16,
    color: 'white',
    marginBottom: 10,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: width * 0.85,
    marginBottom: 10,
  },
  otpBox: {
    width: 50,
    height: 60,
    borderRadius: 10,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#fa4447',
  },
  otpBoxText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fa4447',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Semi-transparent background
  },
  modalContent: {
    width: width * 0.9,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  infoContainer: {
    width: '100%',
    alignItems: 'center',
  },
  photo: {
    width: 200,
    height: 200,
    marginBottom: 20,
    borderRadius: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginVertical: 5,
  },
  infoLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  infoText: {
    fontSize: 16,
    color: '#333',
    flex: 2,
    textAlign: 'left',
  },
  buttonContainer: {
    marginTop: 20,
    width: '100%',
    flexDirection: 'column',
    gap: 10,
  },
  actionButton: {
    paddingVertical: 12,
    borderRadius: 5,
    alignItems: 'center',
  },
  entryButton: {
    backgroundColor: '#28a745', // Green for entry
  },
  exitButton: {
    backgroundColor: '#dc3545', // Red for exit
  },
  cancelButton: {
    backgroundColor: '#6c757d', // Gray for cancel
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorText: {
    fontSize: 18,
    color: 'red',
    textAlign: 'center',
    marginVertical: 20,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  permissionText: {
    fontSize: 18,
    margin: 10,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#0099cc',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});