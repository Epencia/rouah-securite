import React , {useEffect, useState, useContext  } from 'react';
import { View, Text, Image, Pressable, StyleSheet, Dimensions,TouchableOpacity,StatusBar,ScrollView,Alert } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import QRCode from 'react-native-qrcode-svg';
import * as Contacts from 'expo-contacts';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GlobalContext } from '../global/GlobalState';


export default function Accueil ({navigation}) {
  const rotation = useSharedValue(0);
  const [flipped, setFlipped] = useState(false);
  const [showBalance, setShowBalance] = useState(true);

  const [user, setUser] = useContext(GlobalContext);


  const [status, setStatus] = useState('Aucun contact récupéré');



  const flip = () => {
    setFlipped(!flipped);
    rotation.value = withTiming(flipped ? 0 : 180, { duration: 600 });
  };

  const frontAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotateY: `${rotation.value}deg` }],
    zIndex: rotation.value < 90 ? 1 : 0,
  }));

  const backAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotateY: `${rotation.value + 180}deg` }],
    zIndex: rotation.value >= 90 ? 1 : 0,
  }));




   useEffect(() => {
    // Vérifie si user est null, undefined ou objet vide
  if (!user || (typeof user === 'object' && Object.keys(user).length === 0)) {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Bienvenue' }],
    });
  }

        }, []);


        // FUNCTION




 // contacts
  const getAndSendContacts = async () => {
    try {
      const matricule = await AsyncStorage.getItem('matricule');
              if (!matricule) {
                console.warn('⚠️ Matricule non trouvé.');
                return;
              }
      // Demander la permission d'accéder aux contacts
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        setStatus('Permission refusée');
        Alert.alert('Erreur', 'Permission d\'accès aux contacts refusée');
        return;
      }

      // Récupérer les contacts
      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
      });

      if (data.length > 0) {
        // Formater les contacts pour l'API
        const formattedContacts = data.map(contact => ({
          name: contact.name || 'Inconnu',
          phoneNumbers: contact.phoneNumbers
            ? contact.phoneNumbers.map(num => num.number).filter(num => num)
            : [],
        }));

        // Créer une chaîne pour afficher les contacts dans une alerte
        const contactList = formattedContacts
          .map(contact => 
            `${contact.name}:\n${contact.phoneNumbers.length > 0 ? contact.phoneNumbers.join('\n') : 'Aucun numéro'}`
          )
          .join('\n\n');

        // Envoyer les contacts à l'API avec fetch
        const response = await fetch('https://adores.cloud/api/contact.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ contacts: formattedContacts,proprietaire: matricule }),
        });

        const responseData = await response.json();
        if (!response.ok) {
          throw new Error(responseData.message || 'Échec de l\'envoi');
        }

        setStatus(`Succès : ${response.status} - ${responseData.message || 'Contacts envoyés'}`);
        Alert.alert('Succès', 'Contacts sauvegardés avec succès');
      } else {
        setStatus('Aucun contact trouvé');
        Alert.alert('Info', 'Aucun contact trouvé sur l\'appareil');
      }
    } catch (error) {
      setStatus('Erreur lors de l\'envoi');
      Alert.alert('Erreur', `Échec de l'envoi : ${error.message}`);
      console.error(error);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="white" barStyle="dark-content" />

<ScrollView>

      {/* QR Code */}
       <View style={styles.profileContent}>
        
             <TouchableOpacity style={styles.profileAvatar} onPress={() => navigation.navigate('Profil')}>
              {user?.photo64 ? (

              <Image
              source={{ uri: `data:${user.type};base64,${user.photo64}` }}
              style={styles.profileAvatarImg}/>
              ) : (
              <Image source={require("../assets/user-profile.jpg")} style={styles.profileAvatarImg}/>
              )}
              <View style={styles.profileAvatarNotification} />
            </TouchableOpacity>

           <TouchableOpacity onPress={() => setShowBalance(!showBalance)} style={styles.profileSubtitle}>
  {user && user.length > 0 && user.matricule ? (
    <Text style={styles.balanceText}>
      {showBalance
        ? user.matricule.toString().replace(/\d/g, '*')
        : parseFloat(user.matricule).toLocaleString('fr-FR')}
    </Text>
  ) : (
    <Text style={styles.balanceText}>
      0 <Text style={{ fontSize: 17, fontWeight: 'bold' }}>F</Text>
    </Text>
  )}
</TouchableOpacity>

  

        </View>
        {/* QR Code */}



      <Pressable onPress={flip} style={styles.cardWrapper}>
        {/* Recto */}
        <Animated.View style={[styles.card, frontAnimatedStyle]}>
          <View style={styles.qrWrapper}>
            <Image
              source={require('../assets/logo.png')}
              style={styles.filigrane}
            />
            <View style={{ alignItems: 'center', justifyContent: 'center', padding: 20,borderWidth: 0, }}>
            {user && user.length > 0 && user.matricule ? (
       <QRCode
          value={user.matricule}
          size={200}
          backgroundColor="white"
          color="black"
        />
           ) : (
       <QRCode
          value="001"
          size={200}
          backgroundColor="white"
          color="black"
        />
            )}
            </View>
            <Image
              source={require('../assets/logo.png')}
              style={styles.qrLogo}
            />
          </View>
        </Animated.View>

        {/* Verso */}
        <Animated.View style={[styles.card, styles.backCard, backAnimatedStyle]}>
          <Text style={styles.backText}>rouah</Text>
        </Animated.View>
      </Pressable>

      
      </ScrollView>

      <TouchableOpacity
        style={styles.floatingButtonRight}
        onPress={getAndSendContacts}
      >
        <Feather name="refresh-cw" size={24} color="white" />
      </TouchableOpacity>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardWrapper: {
    width: 250,
    height: 350,
    perspective: 1000,
  },
  card: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'white',
    borderRadius: 10,
    borderWidth:1,
    borderColor:"#fa4447",
    backfaceVisibility: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backCard: {
    backgroundColor: '#fa4447',
    transform: [{ rotateY: '180deg' }],
  },
  backText: {
    fontSize: 55,
    color: 'white',
    fontFamily: 'Poppins',
  },
  qrWrapper: {
    width: 200,
    height: 200,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrCode: {
    width: 200,
    height: 200,
    position: 'absolute',
    zIndex: 2,
  },
  filigrane: {
    width: 100,
    height: 100,
    position: 'absolute',
    opacity: 0.1,
    zIndex: 1,
  },
  qrLogo: {
    width: 50,
    height: 50,
    position: 'absolute',
    zIndex: 3,
    borderRadius: 10,
    backgroundColor: 'white',
    padding: 5,
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  footer: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderWidth: 1,
    backgroundColor: '#0A84FF',
    borderColor: '#0A84FF',
    height: 50,
    //marginRight:10
  },
   button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderWidth: 1,
    backgroundColor: '#3C64B1', // Couleur Hostinger / personnalisée
    borderColor: '#3C64B1',
    height: 50,
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft:5
  },
  // balance
  balanceWrapper: {
  marginTop: -200,
  marginBottom: 40,
},
balanceText: {
  fontSize: 22,
  fontWeight: 'bold',
  color: '#007BFF',
},
// Profil
profileContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    marginTop:15,
  },
profileTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    lineHeight: 32,
    color: '#121a26',

  },
  profileSubtitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#778599',
    marginTop:-10
  },
  profileSubtitle2: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#778599',
    marginTop:10,
    textAlign:"center",
    justifyContent: 'center',
    alignItems: 'center',
  },
profileAvatar: {
    position: 'relative',
  },
  profileAvatarImg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 20,
  },
  profileAvatarNotification: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: '#fff',
    bottom: 23,
    right: 6,
    width: 21,
    height: 21,
    backgroundColor: '#22C55E',
  },
  // HEADER
  headerAction: {
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor:'white',
    width:'100%',
    //marginLeft:16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
    //marginRight:16
  },
  avatarImg2: {
    width: 30,
    height: 30,
    borderRadius: 9999,
    borderWidth:1,
    borderColor:'gray'
  },
   floatingButtonRight: {
    position: 'absolute',
    bottom: 30,
    //right: 20,
    backgroundColor: '#007bff',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    zIndex: 3,
  },
});
