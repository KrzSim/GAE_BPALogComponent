sap.ui.require(
    [
        'sap/fe/test/JourneyRunner',
        'jobexecutionlog/test/integration/FirstJourney',
		'jobexecutionlog/test/integration/pages/LoadLoggingList',
		'jobexecutionlog/test/integration/pages/LoadLoggingObjectPage'
    ],
    function(JourneyRunnerComingIn, opaJourney, LoadLoggingList, LoadLoggingObjectPage) {
        'use strict';
        var JourneyRunner = new JourneyRunner({
            // start index.html in web folder
            launchUrl: sap.ui.require.toUrl('jobexecutionlog') + '/index.html'
        });

       
        JourneyRunner.run(
            {
                pages: { 
					onTheLoadLoggingList: LoadLoggingList,
					onTheLoadLoggingObjectPage: LoadLoggingObjectPage
                }
            },
            opaJourney.run
        );
    }
);